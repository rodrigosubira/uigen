"use client";

import { ToolInvocation } from "ai";
import { Loader2 } from "lucide-react";

export function getToolLabel(
  toolName: string,
  args: Record<string, unknown>
): string {
  const path = typeof args?.path === "string" ? args.path : "";

  if (toolName === "str_replace_editor") {
    const command = args?.command;
    const suffix = path || "file";
    switch (command) {
      case "create":
        return `Creating ${suffix}`;
      case "str_replace":
        return `Editing ${suffix}`;
      case "insert":
        return `Editing ${suffix}`;
      case "view":
        return `Viewing ${suffix}`;
      case "undo_edit":
        return `Undoing edit on ${suffix}`;
    }
  }

  if (toolName === "file_manager") {
    const command = args?.command;
    const suffix = path || "file";
    switch (command) {
      case "rename":
        return `Renaming ${suffix}`;
      case "delete":
        return `Deleting ${suffix}`;
    }
  }

  return toolName;
}

interface ToolInvocationLabelProps {
  toolInvocation: ToolInvocation;
}

export function ToolInvocationLabel({ toolInvocation }: ToolInvocationLabelProps) {
  const label = getToolLabel(toolInvocation.toolName, toolInvocation.args);

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {toolInvocation.state === "result" && toolInvocation.result ? (
        <>
          <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
          <span className="text-neutral-700">{label}</span>
        </>
      ) : (
        <>
          <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
          <span className="text-neutral-700">{label}</span>
        </>
      )}
    </div>
  );
}
