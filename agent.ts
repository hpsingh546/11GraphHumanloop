import {
  Annotation,
  END,
  MemorySaver,
  MessagesAnnotation,
  START,
  StateGraph,
} from "@langchain/langgraph";

const stateAnnotaton = Annotation.Root({
  ...MessagesAnnotation.spec,
  firstdraft: Annotation<string>,
});
async function draft(state: typeof stateAnnotaton.State) {
  console.log("draft is ready");
  //llm call
  return { firstdraft: "this is our first draft" };
}

async function send(state: typeof stateAnnotaton.State) {
  console.log("send email", state.firstdraft);
  //llm call
  return state;
}
const graph = new StateGraph(stateAnnotaton)
  .addNode("draft", draft)
  .addNode("send", send)
  .addEdge(START, "draft")
  .addEdge("draft", "send")
  .addEdge("send", END);
const app = graph.compile({ checkpointer: new MemorySaver() });

async function main() {
  const result = await app.invoke(
    {
      messages: [
        {
          role: "human",
          content: `Write a email to my boss about the progress of the project.`,
        },
      ],
    },
    { configurable: { thread_id: "1" } },
  );

  console.log("result", JSON.stringify(result, null, 2));
}
main();
