# LinkedIn Post — api-response-toolkit

> Copy the content below and paste it into LinkedIn. Attach the landing page screenshot or share the link for better reach.

---

I just published my first npm package — api-response-toolkit 🚀

Every Node.js backend has the same problem.

Every route returns a different JSON shape.

One returns `{ data }`, another returns `{ result }`, errors have inconsistent fields, and pagination is hand-rolled every single time.

So I built a solution.

**api-response-toolkit** standardizes API responses, error handling, and pagination across Express and Fastify backends — with zero boilerplate.

✅ One shape for success:

```json
{ "success": true, "message": "User fetched", "data": {...}, "meta": null, "timestamp": "..." }
```

🚫 One shape for errors:

```json
{ "success": false, "message": "Not found", "errorCode": "NOT_FOUND", "details": null, "timestamp": "..." }
```

📄 One shape for pagination:

```json
{ "success": true, "data": [...], "pagination": { "page": 1, "limit": 20, "total": 87, "totalPages": 5, "hasNext": true, "hasPrev": false } }
```

**What's included:**

→ 3 helper functions (success, error, paginate)

→ 6 custom error classes (NotFoundError, ValidationError, UnauthorizedError, ForbiddenError, ConflictError, AppError)

→ Express middleware (res.success, res.error, res.paginate + asyncHandler + global error handler)

→ Fastify plugin (reply decorators + setErrorHandler)

→ Full TypeScript support with module augmentation

→ Dual CJS/ESM build

→ 36 unit tests + 6 end-to-end smoke tests

**Install:**

```bash
npm install @0xzahed/api-response-toolkit
```

**Links:**

📦 npm: https://www.npmjs.com/package/@0xzahed/api-response-toolkit

🐙 GitHub: https://github.com/0xzahed/api-response-toolkit

🌐 Landing page: https://site-gamma-livid-13.vercel.app

Built with TypeScript, tsup, Vitest, and a lot of coffee ☕

If you're building Express or Fastify APIs, give it a try. Feedback welcome! 💬

#nodejs #express #fastify #typescript #npm #opensource #webdevelopment #backend #api #javascript

---

## Tips for posting

1. **Attach an image** — Take a screenshot of the landing page (https://site-gamma-livid-13.vercel.app) and attach it. LinkedIn posts with images get 2x more engagement.

2. **Tag people** — Tag any developer friends or Node.js community members who might be interested.

3. **Post timing** — Best times: Tuesday-Thursday, 8-10 AM or 12-1 PM (your timezone).

4. **Engage** — Reply to every comment within the first hour. It boosts the algorithm.

5. **Share in groups** — Post in Node.js, JavaScript, and TypeScript LinkedIn groups.
