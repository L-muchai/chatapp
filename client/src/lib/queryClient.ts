import { QueryClient, QueryFunction } from "@tanstack/react-query";

// Get API URL from environment or default to localhost:8080
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  // Prepend API_URL if the url doesn't start with http
  const fullUrl = url.startsWith('http') ? url : `${API_URL}${url}`;
  
  // Get token from localStorage for authorization
  const token = localStorage.getItem("token");
  
  const res = await fetch(fullUrl, {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    // Build the full URL with API_URL
    const endpoint = queryKey.join("/");
    const fullUrl = endpoint.startsWith('http') ? endpoint : `${API_URL}/${endpoint}`;
    
    // Get token from localStorage for authorization
    const token = localStorage.getItem("token");
    
    const res = await fetch(fullUrl, {
      headers: {
        ...(token && { "Authorization": `Bearer ${token}` }),
      },
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});