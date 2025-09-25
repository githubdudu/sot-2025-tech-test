import React, { useState, useRef, useEffect, use } from "react";
import OpenAI from "openai";
import "./App.css";
import useMessageTree from "./useMessageTree";
import type { Message } from "./useMessageTree";

function App() {
  const [
    getMessages,
    appendChild,
    activeLeftNode,
    activeRightNode,
    canActiveLeftNode,
    canActiveRightNode,
  ] = useMessageTree();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput("");
    setError(null);

    const newUserMessage: Message = {
      type: "human",
      content: userMessage,
      id: Date.now().toString(),
      children: [],
      parent: null,
      activeChildren: -1,
    };

    // Append the human message to the tree
    appendChild(messages.length + 1, newUserMessage);
    // Update the messages state
    setMessages(getMessages());
    await generateResponse([...messages, newUserMessage]);
  };

  const getActiveNumber = (message: Message): number => {
    if (!message.parent) return 0;
    return message.parent.activeChildren + 1;
  }

  const getSiblingCount = (message: Message): number => {
    return message.parent?.children.length || 0;
  };


  const generateResponse = async (messageHistory: Message[]) => {
    setLoading(true);
    setError(null);

    try {
      const openai = new OpenAI({
        apiKey: import.meta.env.VITE_OPENAI_API_KEY,
        dangerouslyAllowBrowser: true,
      });

      const stream = await openai.chat.completions.create({
        model: "gpt-4.1-nano",
        messages: messageHistory.map((m) => ({
          role: m.type === "human" ? "user" : "assistant",
          content: m.content,
        })),
        stream: true,
      });

      let assistantMessage = "";
      let isFirstChunk = true;
      const newMessage: Message = {
        type: "robot",
        content: assistantMessage,
        id: Date.now().toString(),
        children: [],
        parent: null,
        activeChildren: -1,
      };

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          assistantMessage += content;
          if (isFirstChunk) {
            setLoading(false);
            isFirstChunk = false;
            newMessage.content = assistantMessage;
            appendChild(messageHistory.length + 1, newMessage);
            setMessages(getMessages());
          } else {
            newMessage.content = assistantMessage;
            // Update the messages state to reflect the new content
            setMessages(getMessages());
          }
        }
      }
      inputRef.current?.focus();
    } catch (err) {
      setLoading(false);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred");
      }
    }
  };

  const startEdit = (message: Message) => {
    setEditingId(message.id);
    setEditText(message.content);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText("");
  };

  const saveEdit = async (messageId: string) => {
    if (!editText.trim()) return;

    const messageIndex = messages.findIndex((m) => m.id === messageId);
    if (messageIndex === -1) return;

    const updatedMessages = messages.slice(0, messageIndex);
    const newMessage: Message = {
      type: "human",
      content: editText.trim(),
      id: messages[messageIndex].id,
      children: [],
      parent: null,
      activeChildren: -1,
    };

    appendChild(messageIndex + 1, newMessage);
    setMessages(getMessages());
    setEditingId(null);
    setEditText("");

    await generateResponse([...updatedMessages, newMessage]);
  };

  const onClickNavButtonLeft = (message: Message) => {
    activeLeftNode(message);
    setMessages(getMessages());
  };
  
  const onClickNavButtonRight = (message: Message) => {
    activeRightNode(message);
    setMessages(getMessages());
  };

  const renderMessage = (message: Message): React.JSX.Element => {
    const isEditing = editingId === message.id;
    const activeNumber = getActiveNumber(message);
    const siblingCount = getSiblingCount(message);

    return (
      <div key={message.id} className={`message ${message.type}`}>
        {isEditing ? (
          <div className="edit-container">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="edit-textarea"
              autoFocus
            />
            <div className="edit-buttons">
              <button
                onClick={() => saveEdit(message.id)}
                disabled={loading || !editText.trim()}
                className="save-button"
              >
                Save
              </button>
              <button
                onClick={cancelEdit}
                disabled={loading}
                className="cancel-button"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="message-wrapper">
            <div className="message-content">{message.content}</div>
            {message.type === "human" && (
              <button
                onClick={() => startEdit(message)}
                className="edit-button"
                disabled={loading}
              >
                Edit
              </button>
            )}
            {message.type === "human" && siblingCount > 1 && (
              <div className="navigation-buttons">
                <button
                  onClick={() => {onClickNavButtonLeft(message)}}
                  className="nav-button"
                  disabled={!canActiveLeftNode(message)}
                >
                  &lt;
                </button>
                <span className="nav-indicator">
                  {activeNumber}/{siblingCount}
                </span>
                <button
                  onClick={() => {onClickNavButtonRight(message)}}
                  className="nav-button"
                  disabled={!canActiveRightNode(message)}
                >
                  &gt;
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderMessages = (): React.JSX.Element[] => {
    return messages.map(renderMessage);
  };

  return (
    <div className="app">
      <div className="chat-container">
        <div className="messages">
          {renderMessages()}
          {loading && (
            <div className="message assistant">
              <div className="loading">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
          {error && <div className="error-message">Error: {error}</div>}
          <div ref={messagesEndRef} />
        </div>
        <form onSubmit={handleSubmit} className="input-form">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="input-box"
            disabled={loading}
          />
          <button type="submit" disabled={loading || !input.trim()}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
