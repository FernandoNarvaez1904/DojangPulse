import { z } from "zod";
import type { Contracts } from "../router";
import { allowedRoles, optIn } from "./policy";
import { publicId } from "../services/identity";
import { rosterEvent } from "./dto";

function envelope(schema: z.ZodType, io: "input" | "output") {
  const json = z.toJSONSchema(z.object({ json: schema }), { io });
  delete json.$schema;
  return { "application/json": { schema: json } };
}
export function specification(contracts: Contracts) {
  const paths: Record<string, unknown> = {};
  for (const [key, { input, output }] of contracts) {
    const [domain, operation] = key.split(".");
    paths["/rpc/v1/" + domain + "/" + operation] = {
      post: {
        operationId: key,
        tags: [domain],
        "x-roles":
          key === "attendance.selfCheckIn"
            ? ["student"]
            : ["admin", ...allowedRoles[key]],
        "x-required-grant": optIn[key],
        requestBody: { required: true, content: envelope(input, "input") },
        responses: {
          200: { description: "Success", content: envelope(output, "output") },
          400: { description: "Invalid input or cursor" },
          401: { description: "Session required" },
          403: { description: "Permission denied" },
          404: { description: "Record unavailable" },
          409: { description: "Data conflict" },
          default: { description: "oRPC error" },
        },
      },
    };
  }
  paths["/rpc/v1/attendance/stream"] = {
    get: {
      operationId: "attendance.stream",
      parameters: [
        {
          in: "query",
          name: "classId",
          required: true,
          schema: z.toJSONSchema(publicId),
        },
      ],
      responses: {
        200: {
          description: "Server-sent roster events with a JSON data field",
          content: {
            "text/event-stream": {
              schema: { type: "string" },
              "x-event-schema": z.toJSONSchema(rosterEvent),
            },
          },
        },
      },
    },
  };
  return {
    openapi: "3.1.0",
    info: { title: "Dojang Core", version: "1.0.0" },
    security: [{ session: [] }],
    components: {
      securitySchemes: {
        session: {
          type: "apiKey",
          in: "cookie",
          name: "better-auth.session_token",
          description:
            "Current Better Auth browser session. HTTPS deployments use the secure cookie prefix.",
        },
      },
    },
    paths,
  };
}
// Same-origin console. Never send schemas, credentials or responses to a hosted renderer.
export const consoleHtml = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dojang Core · API v1</title>
<style>body{font:16px system-ui;margin:3rem auto;padding:0 1rem;max-width:60rem;color:#142645}select,textarea,button,pre{display:block;box-sizing:border-box;width:100%;padding:1rem;margin:.75rem 0;border:1px solid #cad5e2;border-radius:.4rem}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f7fc}button{background:#003796;color:white;font-weight:600;cursor:pointer}</style>
<h1>Dojang Core · API v1</h1><a href="/rpc/v1/openapi.json">OpenAPI specification</a>
<p>Requests use your current admin session. Writes affect this installation.</p>
<label>Operation<select id="operation"></select></label>
<details open><summary>Request and response schemas</summary><pre id="spec"></pre></details>
<form><label>JSON request<textarea rows="7">{"json":{}}</textarea></label><button>Send POST request</button></form>
<pre id="result" aria-live="polite"></pre>
<script type="module">
const select=document.querySelector('select'),body=document.querySelector('textarea'),result=document.querySelector('#result')
const {paths}=await (await fetch('/rpc/v1/openapi.json')).json()
for(const path of Object.keys(paths).sort())if(paths[path].post)select.add(new Option(paths[path].post.operationId,path))
select.onchange=()=>{document.querySelector('#spec').textContent=JSON.stringify(paths[select.value].post,null,2);result.textContent='';body.value='{"json":{}}'}
select.onchange()
document.querySelector('form').onsubmit=async event=>{
event.preventDefault()
try{
const payload=JSON.stringify(JSON.parse(body.value))
if(!confirm('Execute '+select.value+' on '+location.host+'?'))return
const response=await fetch(select.value,{method:'POST',headers:{'Content-Type':'application/json'},body:payload})
result.textContent=response.status+' '+JSON.stringify(await response.json(),null,2)
}catch(e){result.textContent=e.message}
}
</script></html>`;
