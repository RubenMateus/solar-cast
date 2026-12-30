import { expect, test } from "@playwright/test";

const send = (token: string) => ({ headers: { authorization: `Bearer ${token}` } });

test("only runs the evening job with the right token", async ({ request }) => {
  expect((await request.post("/api/save-forecasts")).status()).toBe(401);
  expect((await request.post("/api/save-forecasts", send("guess"))).status()).toBe(401);
  const accepted = await request.post("/api/save-forecasts", send("evening-token"));
  expect(accepted.status()).toBe(200);
  expect(await accepted.json()).toEqual({ saved: 0, failed: 0 });
});
