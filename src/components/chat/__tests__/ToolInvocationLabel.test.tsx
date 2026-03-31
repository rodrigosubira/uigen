import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, test, describe } from "vitest";
import { getToolLabel, ToolInvocationLabel } from "../ToolInvocationLabel";

afterEach(cleanup);

describe("getToolLabel", () => {
  test("str_replace_editor create returns Creating with path", () => {
    expect(getToolLabel("str_replace_editor", { command: "create", path: "/App.jsx" }))
      .toBe("Creating /App.jsx");
  });

  test("str_replace_editor str_replace returns Editing with path", () => {
    expect(getToolLabel("str_replace_editor", { command: "str_replace", path: "/App.jsx" }))
      .toBe("Editing /App.jsx");
  });

  test("str_replace_editor insert returns Editing with path", () => {
    expect(getToolLabel("str_replace_editor", { command: "insert", path: "/Card.jsx" }))
      .toBe("Editing /Card.jsx");
  });

  test("str_replace_editor view returns Viewing with path", () => {
    expect(getToolLabel("str_replace_editor", { command: "view", path: "/App.jsx" }))
      .toBe("Viewing /App.jsx");
  });

  test("str_replace_editor undo_edit returns Undoing edit on path", () => {
    expect(getToolLabel("str_replace_editor", { command: "undo_edit", path: "/App.jsx" }))
      .toBe("Undoing edit on /App.jsx");
  });

  test("file_manager rename returns Renaming with path", () => {
    expect(getToolLabel("file_manager", { command: "rename", path: "/old.jsx" }))
      .toBe("Renaming /old.jsx");
  });

  test("file_manager delete returns Deleting with path", () => {
    expect(getToolLabel("file_manager", { command: "delete", path: "/old.jsx" }))
      .toBe("Deleting /old.jsx");
  });

  test("unknown tool falls back to raw tool name", () => {
    expect(getToolLabel("some_unknown_tool", { command: "foo" }))
      .toBe("some_unknown_tool");
  });

  test("missing path falls back to 'file'", () => {
    expect(getToolLabel("str_replace_editor", { command: "create" }))
      .toBe("Creating file");
  });
});

describe("ToolInvocationLabel component", () => {
  test("shows green dot and label when state is result", () => {
    const { container } = render(
      <ToolInvocationLabel
        toolInvocation={{
          toolCallId: "1",
          toolName: "str_replace_editor",
          args: { command: "create", path: "/App.jsx" },
          state: "result",
          result: "Success",
        }}
      />
    );

    expect(screen.getByText("Creating /App.jsx")).toBeDefined();
    expect(container.querySelector(".bg-emerald-500")).not.toBeNull();
    expect(container.querySelector(".animate-spin")).toBeNull();
  });

  test("shows spinner when state is call (in-progress)", () => {
    const { container } = render(
      <ToolInvocationLabel
        toolInvocation={{
          toolCallId: "1",
          toolName: "str_replace_editor",
          args: { command: "str_replace", path: "/App.jsx" },
          state: "call",
        }}
      />
    );

    expect(screen.getByText("Editing /App.jsx")).toBeDefined();
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    expect(container.querySelector(".bg-emerald-500")).toBeNull();
  });

  test("displays friendly label, not raw tool name", () => {
    render(
      <ToolInvocationLabel
        toolInvocation={{
          toolCallId: "1",
          toolName: "file_manager",
          args: { command: "delete", path: "/old.jsx" },
          state: "result",
          result: { success: true },
        }}
      />
    );

    expect(screen.getByText("Deleting /old.jsx")).toBeDefined();
    expect(screen.queryByText("file_manager")).toBeNull();
  });
});
