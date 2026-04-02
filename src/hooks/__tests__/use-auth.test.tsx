import { test, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAuth } from "@/hooks/use-auth";
import { signIn as signInAction, signUp as signUpAction } from "@/actions";
import { getAnonWorkData, clearAnonWork } from "@/lib/anon-work-tracker";
import { getProjects } from "@/actions/get-projects";
import { createProject } from "@/actions/create-project";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/actions", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/lib/anon-work-tracker", () => ({
  getAnonWorkData: vi.fn(),
  clearAnonWork: vi.fn(),
}));

vi.mock("@/actions/get-projects", () => ({
  getProjects: vi.fn(),
}));

vi.mock("@/actions/create-project", () => ({
  createProject: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getAnonWorkData).mockReturnValue(null);
  vi.mocked(getProjects).mockResolvedValue([]);
  vi.mocked(createProject).mockResolvedValue({ id: "new-project-id" } as any);
});

test("returns signIn, signUp, and isLoading", () => {
  const { result } = renderHook(() => useAuth());

  expect(result.current.signIn).toBeTypeOf("function");
  expect(result.current.signUp).toBeTypeOf("function");
  expect(result.current.isLoading).toBe(false);
});

test("signIn sets isLoading during the call", async () => {
  let resolveSignIn!: (value: any) => void;
  vi.mocked(signInAction).mockImplementation(
    () => new Promise((resolve) => { resolveSignIn = resolve; })
  );

  const { result } = renderHook(() => useAuth());

  let signInPromise: Promise<any>;
  act(() => {
    signInPromise = result.current.signIn("user@test.com", "password123");
  });

  expect(result.current.isLoading).toBe(true);

  await act(async () => {
    resolveSignIn({ success: false, error: "Invalid credentials" });
    await signInPromise!;
  });

  expect(result.current.isLoading).toBe(false);
});

test("signIn returns result and does not navigate on failure", async () => {
  vi.mocked(signInAction).mockResolvedValue({
    success: false,
    error: "Invalid credentials",
  });

  const { result } = renderHook(() => useAuth());

  let returnValue: any;
  await act(async () => {
    returnValue = await result.current.signIn("user@test.com", "wrong");
  });

  expect(returnValue).toEqual({ success: false, error: "Invalid credentials" });
  expect(mockPush).not.toHaveBeenCalled();
});

test("signIn navigates to anon work project on success with anonymous data", async () => {
  vi.mocked(signInAction).mockResolvedValue({ success: true });
  vi.mocked(getAnonWorkData).mockReturnValue({
    messages: [{ role: "user", content: "hello" }],
    fileSystemData: { "/App.jsx": "code" },
  });
  vi.mocked(createProject).mockResolvedValue({ id: "anon-proj-123" } as any);

  const { result } = renderHook(() => useAuth());

  await act(async () => {
    await result.current.signIn("user@test.com", "password123");
  });

  expect(createProject).toHaveBeenCalledWith({
    name: expect.stringContaining("Design from"),
    messages: [{ role: "user", content: "hello" }],
    data: { "/App.jsx": "code" },
  });
  expect(clearAnonWork).toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith("/anon-proj-123");
});

test("signIn navigates to most recent project when no anon work", async () => {
  vi.mocked(signInAction).mockResolvedValue({ success: true });
  vi.mocked(getProjects).mockResolvedValue([
    { id: "proj-1" },
    { id: "proj-2" },
  ] as any);

  const { result } = renderHook(() => useAuth());

  await act(async () => {
    await result.current.signIn("user@test.com", "password123");
  });

  expect(mockPush).toHaveBeenCalledWith("/proj-1");
  expect(createProject).not.toHaveBeenCalled();
});

test("signIn creates new project when no anon work and no existing projects", async () => {
  vi.mocked(signInAction).mockResolvedValue({ success: true });
  vi.mocked(getProjects).mockResolvedValue([]);
  vi.mocked(createProject).mockResolvedValue({ id: "fresh-proj" } as any);

  const { result } = renderHook(() => useAuth());

  await act(async () => {
    await result.current.signIn("user@test.com", "password123");
  });

  expect(createProject).toHaveBeenCalledWith({
    name: expect.stringMatching(/^New Design #\d+$/),
    messages: [],
    data: {},
  });
  expect(mockPush).toHaveBeenCalledWith("/fresh-proj");
});

test("signIn resets isLoading even when action throws", async () => {
  vi.mocked(signInAction).mockRejectedValue(new Error("Network error"));

  const { result } = renderHook(() => useAuth());

  await act(async () => {
    await expect(
      result.current.signIn("user@test.com", "password123")
    ).rejects.toThrow("Network error");
  });

  expect(result.current.isLoading).toBe(false);
});

test("signUp returns result and does not navigate on failure", async () => {
  vi.mocked(signUpAction).mockResolvedValue({
    success: false,
    error: "Email taken",
  });

  const { result } = renderHook(() => useAuth());

  let returnValue: any;
  await act(async () => {
    returnValue = await result.current.signUp("taken@test.com", "password123");
  });

  expect(returnValue).toEqual({ success: false, error: "Email taken" });
  expect(mockPush).not.toHaveBeenCalled();
});

test("signUp navigates to anon work project on success", async () => {
  vi.mocked(signUpAction).mockResolvedValue({ success: true });
  vi.mocked(getAnonWorkData).mockReturnValue({
    messages: [{ role: "user", content: "build a form" }],
    fileSystemData: { "/App.jsx": "form code" },
  });
  vi.mocked(createProject).mockResolvedValue({ id: "signup-proj" } as any);

  const { result } = renderHook(() => useAuth());

  await act(async () => {
    await result.current.signUp("new@test.com", "password123");
  });

  expect(clearAnonWork).toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith("/signup-proj");
});

test("signUp creates new project when no anon work and no projects", async () => {
  vi.mocked(signUpAction).mockResolvedValue({ success: true });

  const { result } = renderHook(() => useAuth());

  await act(async () => {
    await result.current.signUp("new@test.com", "password123");
  });

  expect(createProject).toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith("/new-project-id");
});

test("signUp resets isLoading even when action throws", async () => {
  vi.mocked(signUpAction).mockRejectedValue(new Error("Server error"));

  const { result } = renderHook(() => useAuth());

  await act(async () => {
    await expect(
      result.current.signUp("new@test.com", "password123")
    ).rejects.toThrow("Server error");
  });

  expect(result.current.isLoading).toBe(false);
});

test("anon work with empty messages array is ignored", async () => {
  vi.mocked(signInAction).mockResolvedValue({ success: true });
  vi.mocked(getAnonWorkData).mockReturnValue({
    messages: [],
    fileSystemData: {},
  });
  vi.mocked(getProjects).mockResolvedValue([]);
  vi.mocked(createProject).mockResolvedValue({ id: "empty-anon" } as any);

  const { result } = renderHook(() => useAuth());

  await act(async () => {
    await result.current.signIn("user@test.com", "password123");
  });

  // Should skip the anon work branch and fall through to create a new project
  expect(clearAnonWork).not.toHaveBeenCalled();
  expect(createProject).toHaveBeenCalledWith(
    expect.objectContaining({ messages: [] })
  );
});
