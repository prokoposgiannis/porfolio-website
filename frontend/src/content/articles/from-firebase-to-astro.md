---
title: "From Next.js and Firebase to Astro and a C# API"
description: "Why I rebuilt this site on a static frontend and a small .NET backend, and what I learned on the way."
date: 2026-11-29
tags: ["astro", "dotnet", "typescript"]
draft: true
---

This site started as my first Next.js project, with its data in Firebase. It worked, but for a
portfolio that is mostly text and images it was more machinery than it needed.

## What changed

- **Frontend:** Astro, with TypeScript in its strictest mode. Pages are plain HTML generated at
  build time; React is loaded only where something is interactive (the projects carousel and the
  contact form).
- **Backend:** a .NET Minimal API with SQLite, which serves the projects and sends the contact
  form emails.
- **Types:** the API publishes an OpenAPI spec on every build, and the frontend types are
  generated from it, so both sides agree on the shape of the data.

```ts
const projects = await getProjects(); // typed from the OpenAPI spec
```

## What I learned

_Write the interesting parts here._
