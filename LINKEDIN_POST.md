# LinkedIn Post — api-response-toolkit

> Copy the content below and paste into LinkedIn. Attach a screenshot of the landing page for better reach.

---

Last month I was building a Node.js API and noticed something frustrating.

Route 1 returned `{ user: data }`.
Route 2 returned `{ result: data, count: n }`.
Route 3 returned `{ error: "not found", code: 404 }`.

Every endpoint had a different JSON shape. My frontend team was confused. I was confused. Error handling was inconsistent. Pagination was copy-pasted from Stack Overflow.

So I thought — why not fix this once and for all?

I built **api-response-toolkit** — a lightweight npm package that standardizes API responses, error handling, and pagination for Express and Fastify.

No more guessing what shape the response will be. Every endpoint returns the same predictable structure.

Here's what it looks like:

**Success response:**
```json
{
  "success": true,
  "message": "User fetched",
  "data": { "id": 1, "name": "Ada" },
  "meta": null,
  "timestamp": "2026-09-07T..."
}
```

**Error response:**
```json
{
  "success": false,
  "message": "User not found",
  "errorCode": "NOT_FOUND",
  "details": null,
  "timestamp": "2026-09-07T..."
}
```

**Paginated response:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 87,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

And the best part? It takes literally 3 lines to set up:

```javascript
app.use(responseToolkit());

app.get("/users/:id", asyncHandler(async (req, res) => {
  const user = await db.find(req.params.id);
  if (!user) throw new NotFoundError("User not found");
  res.success(user, "User fetched");
}));

app.use(errorHandler()); // catches and formats all errors automatically
```

That's it. No try/catch. No manual `res.status(404).json({...})`. Just throw an error and the global handler formats it.

**What's inside the package:**

🔹 3 helper functions — success(), error(), paginate()

🔹 6 error classes — NotFoundError, ValidationError, UnauthorizedError, ForbiddenError, ConflictError, and a base AppError for custom cases

🔹 Express middleware — attaches res.success(), res.error(), res.paginate() to every response

🔹 Fastify plugin — same decorators on reply, plus a global error handler

🔹 Full TypeScript support — type definitions, module augmentation for Express Response and Fastify Reply

🔹 Dual CJS/ESM build — works in both CommonJS and ES module projects

🔹 36 unit tests + 6 end-to-end smoke tests against a real Express server

I also built a landing page with full documentation and code examples.

**Install it:**
```bash
npm install @0xzahed/api-response-toolkit-js
```

**Links:**
📦 npm — https://www.npmjs.com/package/@0xzahed/api-response-toolkit-js
🐙 GitHub — https://github.com/0xzahed/api-response-toolkit-js
🌐 Landing page — https://site-gamma-livid-13.vercel.app

This is my first open-source package. I learned a lot building it — dual module builds with tsup, subpath exports, module augmentation in TypeScript, testing with Vitest, CI/CD with GitHub Actions, and publishing to npm.

If you're building Express or Fastify APIs, give it a try. And if you have any feedback or feature requests, I'd love to hear them. 💬

#nodejs #express #fastify #typescript #npm #opensource #webdevelopment #backend #api #javascript #softwareengineering

---

## Posting tips

1. **Attach an image** — Screenshot the landing page (https://site-gamma-livid-13.vercel.app). LinkedIn posts with images get 2x more engagement.

2. **Best time to post** — Tuesday, Wednesday, or Thursday between 8-10 AM. Avoid weekends.

3. **Engage early** — Reply to every comment within the first hour. It signals the algorithm to show your post to more people.

4. **Share in groups** — Post in "Node.js Developers", "JavaScript Community", and "TypeScript" LinkedIn groups.

5. **Tag connections** — Tag developer friends who might find this useful. But don't over-tag (2-3 people max).

6. **Don't edit after posting** — LinkedIn deprioritizes edited posts. Proofread before hitting post.
