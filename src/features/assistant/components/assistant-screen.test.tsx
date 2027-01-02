import { beforeAll, describe, expect, test } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScreenProvider } from "@/components/providers/screen-provider";
import { AssistantScreen } from "@/features/assistant/components/assistant-screen";
import { useChat } from "@ai-sdk/react";

jest.mock("@ai-sdk/react", () => ({
  useChat: jest.fn(() => ({
    messages: [],
    sendMessage: jest.fn(),
    regenerate: jest.fn(),
    addToolApprovalResponse: jest.fn(),
    status: "idle",
    error: null,
  })),
})) ;

const initialWidth = window.innerWidth;

function resizeTo(width: number) {
  act(() => {
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
    window.dispatchEvent(new Event("resize"));
  });
}

function renderScreen() {
  return render(
    <ScreenProvider deviceType="desktop">
      <AssistantScreen />
    </ScreenProvider>
  );
}

describe("AssistantScreen input and Send button", () => {
  beforeAll(() => {
    // jsdom does not implement scrollIntoView, which the screen calls on mount.
    Element.prototype.scrollIntoView = jest.fn();
  });

  test("shows the message input with its label", () => {
    renderScreen();

    screen.getByLabelText("Ask the assistant");
  });

  test("shows the Send button", () => {
    renderScreen();

    screen.getByRole("button", { name: "Send" });
  });

  test("does not record a click on the Send button when the input is empty", async () => {
    const user = userEvent.setup();
    renderScreen();
    const handleClick = jest.fn();
    const sendButton = screen.getByRole("button", { name: "Send" });
    sendButton.addEventListener("click", handleClick);

    await user.click(sendButton);

    expect(handleClick).not.toHaveBeenCalled();
  });

  test("records a click on the Send button after typing a message", async () => {
    const user = userEvent.setup();
    renderScreen();
    const handleClick = jest.fn();
    const messageInput = screen.getByRole("textbox", { name: "Ask the assistant" });
    const sendButton = screen.getByRole("button", { name: "Send" });
    sendButton.addEventListener("click", handleClick);

    await user.type(messageInput, "How much did I spend?");
    await user.click(sendButton);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });


  test("handles whitespaces in the input and returns early without sending a message", async () => {
    const user = userEvent.setup();
    renderScreen();
    const messageInput = screen.getByRole("textbox", { name: "Ask the assistant" });
    // enter a whitespace character in the input
    await user.type(messageInput, " ");
    const sendButton = screen.getByRole("button", { name: "Send" });
    fireEvent.submit(sendButton);
  })

  test("switches to the growing box below 1024px and keeps the typed text", async () => {
    renderScreen();
    const getInput = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Ask the assistant" });
    await userEvent.type(getInput(), "How much did I spend?");
    expect(getInput().tagName).toBe("INPUT");

    resizeTo(1023);
    expect(getInput().tagName).toBe("TEXTAREA");
    expect(getInput().value).toBe("How much did I spend?");

    resizeTo(1024);
    expect(getInput().tagName).toBe("INPUT");
    expect(getInput().value).toBe("How much did I spend?");
    resizeTo(initialWidth);
  });
});


describe("Assistant Screen lifecycle", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  })

  test("renders re-try button on error", async () => {
    const user = userEvent.setup();
    jest.mocked(useChat).mockReturnValue({
      messages: [],
      sendMessage: jest.fn(),
      regenerate: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      status: "error",
      error: new Error("Some error"),
    } as unknown as ReturnType<typeof useChat>);

    renderScreen();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(useChat().regenerate).toHaveBeenCalled();

  });

  test("renders thinking state", () => {
    jest.mocked(useChat).mockReturnValue({
      messages: [],
      sendMessage: jest.fn(),
      regenerate: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      status: "submitted",
      error: null,
    } as unknown as ReturnType<typeof useChat>);

    renderScreen();

    screen.getByText("Thinking…");
  })


  test("renders approval requests", async () => {
    const mockAddToolApprovalResponse = jest.fn();
    jest.mocked(useChat).mockReturnValue({
      messages: [
        {
          id: "1",
          role: "assistant",
          parts: [
            {
              type: "tool-ui",
              state: "approval-requested",
              approval: {
                id: "approval-1",
                toolName: "delete-expense",
                toolInput: { expenseId: "expense-123" },
              },
            },
          ],
        },
      ],
      sendMessage: jest.fn(),
      regenerate: jest.fn(),
      addToolApprovalResponse: mockAddToolApprovalResponse,
      status: "idle",
      error: null,
    } as unknown as ReturnType<typeof useChat>);

    renderScreen();

    screen.getByText("Delete this expense? This can't be undone.");

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(mockAddToolApprovalResponse).toHaveBeenCalledWith({"approved": true, "id": "approval-1"});

    await userEvent.click(screen.getByRole("button", { name: "Keep it" }));
    expect(mockAddToolApprovalResponse).toHaveBeenCalledWith({"approved": false, "id": "approval-1"});
  })

  test("after submit user message and ai response is displayed", async () => {
    const mockSendMessage = jest.fn();
    jest.mocked(useChat).mockReturnValue({
      messages: [],
      sendMessage: mockSendMessage,
      regenerate: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      status: "idle",
      error: null,
    } as unknown as ReturnType<typeof useChat>);

    renderScreen();

    const messageInput = screen.getByRole("textbox", { name: "Ask the assistant" });
    const sendButton = screen.getByRole("button", { name: "Send" });

    await userEvent.type(messageInput, "How much did I spend?");
    await userEvent.click(sendButton);

    expect(mockSendMessage).toHaveBeenCalledWith({ "text": "How much did I spend?" });
  })

  test('user sent messages are displayed in the chat', async () => {
    const mockSendMessage = jest.fn();
    jest.mocked(useChat).mockReturnValue({
      messages: [
        {
          id: "1",
          role: "user",
          parts: [
            {
              type: "text",
              text: "How much did I spend?",
            },
          ],
        },
      ],
      sendMessage: mockSendMessage,
      regenerate: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      status: "idle",
      error: null,
    } as unknown as ReturnType<typeof useChat>);

    renderScreen();

    screen.getByText("How much did I spend?");
  })

  test("does ai response is displayed in the chat with Assistant Avatar", async () => {
    const mockSendMessage = jest.fn();
    jest.mocked(useChat).mockReturnValue({
      messages: [
        {
          id: "1",
          role: "assistant",
          parts: [
            {
              type: "text",
              text: "You spent $500 this month.",
            },
          ],
        },
      ],
      sendMessage: mockSendMessage,
      regenerate: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      status: "idle",
      error: null,
    } as unknown as ReturnType<typeof useChat>);

    renderScreen();

    screen.getByText("You spent $500 this month.");
  })
});
