import { PUBLIC_ORIGINAL_COMMON_SERVER_URL } from "$env/static/public";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params, url, request }) => {
  if (params.path.startsWith("auth")) {
    const response = await fetch(
      `${PUBLIC_ORIGINAL_COMMON_SERVER_URL}/api/${params.path + url.search}`,
      {
        headers: {
          "user-agent": request.headers.get("user-agent") ?? "",
          cookie: request.headers.get("cookie") ?? "",
        },
      },
    );
    return new Response(response.body, {
      status: response.status,
      headers: {
        "content-type": response.headers.get("content-type") ?? "",
        "set-cookie": response.headers.get("set-cookie") ?? "",
      },
    });
  }
  const response = await fetch(
    `${PUBLIC_ORIGINAL_COMMON_SERVER_URL}/rpc/${params.path + url.search}`,
    {
      headers: {
        "user-agent": request.headers.get("user-agent") ?? "",
        cookie: request.headers.get("cookie") ?? "",
      },
    },
  );
  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "",
    },
  });
};

export const POST: RequestHandler = async ({ request, params, url }) => {
  const body = await request.json();
  if (params.path.startsWith("auth")) {
    const response = await fetch(
      `${PUBLIC_ORIGINAL_COMMON_SERVER_URL}/api/${params.path + url.search}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    const responseData = await response.json();
    return new Response(JSON.stringify(responseData), {
      status: response.status,
      headers: {
        "set-auth-token": response.headers.get("set-auth-token") ?? "",
        "set-cookie": response.headers.get("set-cookie") ?? "",
      },
    });
  }
  const response = await fetch(
    `${PUBLIC_ORIGINAL_COMMON_SERVER_URL}/rpc/${params.path + url.search}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: request.headers.get("cookie") ?? "",
      },
      body: JSON.stringify(body),
    },
  );
  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "",
    },
  });
};
