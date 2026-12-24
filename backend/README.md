# InkSpace backend

## Configure and run

1. Make sure MongoDB is running locally, or create a MongoDB Atlas database.
2. Add `MONGODB_URI` and `JWT_SECRET` from `.env.example` to your existing `.env` (do not overwrite existing settings). Set the URI for your database and replace the JWT placeholder with a long, random secret. Keep `.env` private.
3. Run `npm install`, then `npm run dev` from this folder.
4. Visit `http://localhost:5000/api/test` to confirm the API starts after connecting to MongoDB, or open `http://localhost:5000` to use the InkSpace website.

## API

- `POST /api/auth/register` — JSON body: `{ "name", "email", "password" }`
- `POST /api/auth/login` — JSON body: `{ "email", "password" }`
- `GET /api/blogs` — list published blogs
- `GET /api/blogs/:id` — get a published blog
- `GET /api/blogs/mine` — list the signed-in user's blogs
- `POST /api/blogs` — create a draft or published blog
- `PATCH /api/blogs/:id` — update one of the signed-in user's blogs
- `DELETE /api/blogs/:id` — delete one of the signed-in user's blogs

Registration and login return a JWT. Send it on protected blog requests as `Authorization: Bearer <token>`. Blog writes require `title` and `content`; supported optional fields are `excerpt`, `category`, `coverImage`, and `status` (`draft` or `published`).
