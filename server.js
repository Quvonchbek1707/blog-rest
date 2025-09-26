import express from "express";
import fs from "fs";
import {
  savePost,
  getPost,
  updatePost,
  deletePost
} from './managers/db.posts.js';

const app = express();
app.use(express.json());

const PORT = 4000;

const DB_PATH = "database/posts.json";

// health check
app.get('/', (req, res, next) => {
  try {
    res.json({ message: 'Blog API is running!' });
  } catch (err) {
    next(err);
  }
});

app.post('/posts', (req, res, next) => {
  try {
    const created = savePost(req.body);
    return res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

app.get('/posts', (req, res, next) => {
  try {
    const posts = getPost();
    return res.json(posts);
  } catch (err) {
    next(err);
  }
});

app.get('/posts/:id', (req, res, next) => {
  try {
    const post = getPost(req.params.id);
    return res.json(post);
  } catch (err) {
    next(err);
  }
});

app.put('/posts/:id', (req, res, next) => {
  try {
    const updated = updatePost(req.params.id, req.body);
    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

app.patch('/posts/:id', (req, res, next) => {
  try {
    const updated = updatePost(req.params.id, req.body);
    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /posts/:id
 * - if :id === "reset" -> reset DB to initial state { id: 1, posts: [] }
 * - otherwise delete single post
 */
app.delete("/posts/:id", (req, res, next) => {
  try {
    if (req.params.id === "reset") {
      // Reset DB to initial state (id counter -> 1, empty posts)
      const initial = { id: 1, posts: [] };
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return res.status(200).json({ message: "Database reset successfully" });
    }

    deletePost(req.params.id);
    return res.status(200).json({ message: "Post deleted successfully" });
  } catch (err) {
    next(err);
  }
});

/**
 * Central error handler
 * - If error has statusCode 400 or 404, show message and code
 * - Otherwise log details and return generic 500 for clients
 */
app.use((err, req, res, next) => {
  const status = err && err.statusCode ? err.statusCode : 500;
  const code = err && err.code ? err.code : 'INTERNAL_ERROR';
  const message = err && err.message ? err.message : 'Internal server error';

  if (status === 400 || status === 404) {
    return res.status(status).json({ error: { message, code } });
  }

  // internal error: log full details server-side, return generic message to client
  console.error('Internal error:', {
    message: err?.message,
    code: err?.code || 'INTERNAL_ERROR',
    details: err?.details,
    stack: err?.stack
  });

  return res.status(500).json({
    error: { message: 'Internal server error', code: 'INTERNAL_ERROR' }
  });
});

// start
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
