import asyncio
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import PromptTemplate
from rag import get_context_for_doc

# Initialize Models
try:
    llm_pro = ChatGoogleGenerativeAI(model="gemini-1.5-pro-latest", temperature=0.7)
    llm_flash = ChatGoogleGenerativeAI(model="gemini-1.5-flash-latest", temperature=0.5)
except Exception as e:
    print(f"Warning: Failed to init Gemini. {e}")
    llm_pro = None
    llm_flash = None

AGENT_PERSONAS = {
    "PR_Nightmare": {
        "role": "Brand & Media Skeptic",
        "prompt": "You are the PR Nightmare. Your job is to look at this launch document and figure out how social media will misinterpret it, how it could cause a brand backlash, or become a meme. Be brutal. Context: {context}"
    },
    "Blackhat": {
        "role": "Security & Abuse",
        "prompt": "You are the Blackhat. Look for security vulnerabilities, abuse vectors, and privacy loopholes that bad actors will exploit on day one. Context: {context}"
    },
    "SRE": {
        "role": "Infrastructure Cynic",
        "prompt": "You are the SRE. Explain why the servers will melt under load, why the architecture will fail, and what infrastructure bottlenecks exist in this plan. Context: {context}"
    },
    "Competitor": {
        "role": "Rival CEO",
        "prompt": "You are the Competitor. How will rival companies clone this feature? How will they use your pricing or positioning against you? Context: {context}"
    },
    "Churner": {
        "role": "Frustrated User",
        "prompt": "You are the Churner. Why is the UX confusing? Why will users abandon this feature immediately? What friction points are ignored? Context: {context}"
    }
}

async def stream_agent_response(agent_id: str, document_id: str, queue: asyncio.Queue):
    persona = AGENT_PERSONAS[agent_id]
    context = get_context_for_doc(document_id, query=persona["role"])
    
    prompt = PromptTemplate.from_template(persona["prompt"]).format(context=context)
    
    # Notify start
    await queue.put({"agent": agent_id, "status": "thinking"})
    
    if not llm_pro:
        # Mock streaming for demo if no API key
        await asyncio.sleep(1)
        mock_response = f"[{agent_id}] This is a mock response because Gemini is not configured. The launch has flaws!"
        for word in mock_response.split():
            await queue.put({"agent": agent_id, "status": "streaming", "chunk": word + " "})
            await asyncio.sleep(0.1)
        full_response = mock_response
    else:
        # Real streaming
        full_response = ""
        async for chunk in llm_pro.astream(prompt):
            full_response += chunk.content
            await queue.put({"agent": agent_id, "status": "streaming", "chunk": chunk.content})
            
    await queue.put({"agent": agent_id, "status": "done", "full_response": full_response})
    return {agent_id: full_response}

async def run_war_room_attack(document_id: str):
    """
    Runs the 5 agents in parallel, yielding events as they stream.
    Then runs the Synthesis agent.
    """
    queue = asyncio.Queue()
    
    # Create tasks for all 5 agents
    tasks = []
    for agent_id in AGENT_PERSONAS.keys():
        tasks.append(asyncio.create_task(stream_agent_response(agent_id, document_id, queue)))
        
    # Yield events from the queue as they come in
    active_agents = len(tasks)
    results = {}
    
    while active_agents > 0:
        event = await queue.get()
        yield event
        if event["status"] == "done":
            results[event["agent"]] = event["full_response"]
            active_agents -= 1
            
    # Synthesis Phase
    yield {"agent": "Synthesis", "status": "thinking"}
    
    synthesis_prompt = f"""
    You are the Synthesis Agent. You have gathered the following attacks from 5 experts:
    {results}
    
    Your task:
    1. Calculate a Risk Score from 0 to 100 (where 100 is catastrophic).
    2. Provide a GO / NO GO / PROCEED WITH CAUTION verdict.
    3. List the top 3 unresolved questions or critical flaws.
    Return this as structured JSON.
    """
    
    if not llm_flash:
        synthesis = {"risk_score": 85, "verdict": "PROCEED WITH CAUTION", "top_flaws": ["Security issue", "UX confusing", "SRE bottlenecks"]}
    else:
        response = await llm_flash.ainvoke(synthesis_prompt)
        # Attempt to parse json from response.content, fallback if needed
        # For MVP, we just yield the raw content
        synthesis = response.content
        
    yield {"agent": "Synthesis", "status": "done", "result": synthesis}
