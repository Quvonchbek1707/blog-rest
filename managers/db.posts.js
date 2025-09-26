import fs from "fs";

const DB_PATH = "./database/posts.json";

// createing Error class so that errors can be customized
class ApiError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    if (details) this.details = details;
  }
}

// creating readDb function to read database
function readDb() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    // Any problem reading/parsing the DB is an internal error
    throw new ApiError('Failed to read database file', 500, 'DB_READ_ERROR', { original: err.message });
  }
}

// creating writeDb function to write data to database
function writeDb(obj) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(obj, null, 2), 'utf8'); // using formatter for better readability
  } catch (err) {
    throw new ApiError('Failed to write database file', 500, 'DB_WRITE_ERROR', { original: err.message });
  }
}

// createPost function takes only necessary properties, returns post data with time created
export function createPost({ title, content, category, tags = [] }) {
  try {
    if (!title || !content || !category) { // title, content and category are assumed important
      throw new ApiError('title, content and category are required', 400, 'VALIDATION_ERROR');
    }

    return {
      id: null,
      title,
      content,
      category,
      tags: Array.isArray(tags) ? tags : [],
      createdAt: new Date().toLocaleDateString('en-GB', { // taking creation time and formatting
        minute:'2-digit',
        hour:'2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Unexpected error creating post', 500, 'INTERNAL_ERROR', { original: err?.message });
  }
}

// savePost function saves single post in post and put methods, keeping it saves memory
export function savePost(postData) {
  try {
    const postsData = readDb();

    const newPost = createPost(postData);

    //read id from database and add to post
    newPost.id = postsData.id;
    // increament id so next post will have different id
    postsData.id = Number(postsData.id) + 1;

    postsData.posts.push(newPost);
    writeDb(postsData);

    return newPost;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Unexpected error saving post', 500, 'INTERNAL_ERROR', { original: err?.message });
  }
}

// getPost function  returns single post by id, if no id is given, returns all posts
export function getPost(id = null) {
  try {
    const postsData = readDb();

    if (id === null || id === undefined) {
        // if empty database, just tell its empty instead of showing user internal data
        if (!Array.isArray(postsData.posts) || postsData.posts.length === 0) {
            throw new ApiError('Database is empty', 404, 'EMPTY_DATABASE');
      }
      return postsData.posts;
    }
    // convert id from user for number
    const numericId = Number.parseInt(id, 10);
    if (Number.isNaN(numericId)) {
      throw new ApiError('Id must be a number', 400, 'INVALID_ID');
    }
    // check for existance
    const post = postsData.posts.find(p => p.id === numericId);
    if (!post) {
      throw new ApiError(`Post with id ${numericId} not found`, 404, 'NOT_FOUND');
    }
    return post;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Unexpected error getting post', 500, 'INTERNAL_ERROR', { original: err?.message });
  }
}

// updatePost is used for both put and patch, since id and timecreated are not to be changed
// can we say they are the same? I guess so...
export function updatePost(id, newContent) {
  try {
    const postsData = readDb();

    const numericId = Number.parseInt(id, 10);
    if (Number.isNaN(numericId)) {
      throw new ApiError('Id must be a number', 400, 'INVALID_ID');
    }

    const idx = postsData.posts.findIndex(p => p.id === numericId);
    if (idx === -1) {
      throw new ApiError(`Post with id ${numericId} not found`, 404, 'NOT_FOUND');
    }
    // to keep some properties intact, we go the long way and manually update them
    const original = postsData.posts[idx];
    const updated = {
      ...original,
      ...newContent,
      id: original.id,
      createdAt: original.createdAt
    };

    postsData.posts[idx] = updated;
    writeDb(postsData);

    return updated;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Unexpected error updating post', 500, 'INTERNAL_ERROR', { original: err?.message });
  }
}

// deletePost will delete only one post since id is unique for all
export function deletePost(id) {
  try {
    const postsData = readDb();

    const numericId = Number.parseInt(id, 10);
    if (Number.isNaN(numericId)) {
      throw new ApiError('Id must be a number', 400, 'INVALID_ID');
    }

    const idx = postsData.posts.findIndex(p => p.id === numericId);
    if (idx === -1) {
      throw new ApiError(`Post with id ${numericId} not found`, 404, 'NOT_FOUND');
    }

    postsData.posts.splice(idx, 1);
    writeDb(postsData);

    return { deletedId: numericId };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Unexpected error deleting post', 500, 'INTERNAL_ERROR', { original: err?.message });
  }
}

// resetPosts will clear the database
export function resetPosts() {
  try {
    const initialData = { id: 1, posts: [] };
    writeDb(initialData);
    return { message: "Database reset successfully" };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError("Unexpected error resetting database", 500, "INTERNAL_ERROR", { original: err?.message });
  }
}