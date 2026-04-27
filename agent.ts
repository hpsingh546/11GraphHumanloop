import {
  Annotation,
  Command,
  END,
  interrupt,
  MemorySaver,
  MessagesAnnotation,
  START,
  StateGraph,
} from "@langchain/langgraph";
import readline from "node:readline/promises";
import { json } from "node:stream/consumers";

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
  console.log("doing some work before sending email");
  const approved = interrupt("Do you approve this action? yes/no");
  if (approved === true) {
    console.log("sending email done", approved);
    return {
      messages: [{ role: "assistant", content: "email sent successfully" }],
    };
  } else {
    console.log("approved", approved);
    return {
      messages: [
        { role: "assistant", content: "you reejted to send the email" },
      ],
    };
  }
}
const graph = new StateGraph(stateAnnotaton)
  .addNode("draft", draft)
  .addNode("send", send)
  .addEdge(START, "draft")
  .addEdge("draft", "send")
  .addEdge("send", END);
const app = graph.compile({ checkpointer: new MemorySaver() });

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let interuptArray = [];
  while (true) {
    const query = await rl.question("You: ");
    if (query == "exit") break;

    let input = {
      messages: [
        {
          role: "human",
          content: query,
        },
      ],
    };
    if (interuptArray.length) {
      input = new Command({ resume: query == "yes" ? true : "false" });
    }

    const result = await app.invoke(input, {
      configurable: { thread_id: "1" },
    });
    interuptArray = []; //previous interrupt is resolved so we clear the array
    type stateWithInterrupt = typeof stateAnnotaton.State & {
      __interrupt__: { id: string; value: string }[];
    }; //this has type of the state but also has the interrupt information
    const _result = (result as stateWithInterrupt).__interrupt__;
    if (_result) {
      interuptArray.push(_result[0]);
      console.log("3AI=>", JSON.stringify(_result[0]?.value, null, 2));
    } else
      console.log(
        "4=>",
        result.messages?.[result.messages?.length - 1]?.content,
      );
  }
  rl.close();
}
main();
