export async function onRequestGet() {
  return new Response(JSON.stringify({
    ok: true,
    service: "mahallemiz",
    status: "ok",
    time: new Date().toISOString()
  }), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "x-robots-tag": "noindex, nofollow"
    }
  });
}
