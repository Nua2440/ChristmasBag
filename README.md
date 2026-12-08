# 🎄 Christmas Bag

A festive family gift list. Each Christmas gets its own lists, and family members sign in with an emailed link.

- **Parents** share one gift plan, manage the family and invite people.
- **Adults** (grandparents, aunts and uncles) get a private gift plan and can see everyone's wish lists.
- **Kids** get a wish list and a secret gift list that only they can see. If a kid plans a gift that a parent has already planned for the same person, they get a short "check with Mom first" note. It doesn't say what the parents have planned.
- Nobody ever sees the gifts planned for them.

The site is plain HTML, CSS and JavaScript (no build step), hosted on GitHub Pages. Sign-in and data live in Supabase; row level security in the database enforces who can see what (`supabase/migrations/`).

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css` | Page and styles |
| `app.js` | The app: sign-in, yearly lists, gift plans, wish lists, family and invites |
| `avatar.js` | Avatar builder (age, size, skin tone, hair, extras) |
| `scene.js` | Winter background: sledding hill, cabin, and a frozen pond with a hockey game |
| `config.js` | Supabase project URL and publishable key (safe to be public) |
| `supabase/migrations/` | Database tables, privacy rules and functions |

## One-time Supabase setup (dashboard)

These settings live in the Supabase dashboard for the project:

1. **Authentication → URL Configuration → Redirect URLs:** add `https://nua2440.github.io/ChristmasBag/` so sign-in links come back to this site.
2. **Authentication → Emails → SMTP settings:** turn on custom SMTP (for example Gmail with an app password, or Resend). Supabase's built-in email only delivers to members of your Supabase team and only a few emails an hour, so family members won't get sign-in links without it.
3. Leave **Confirm email** turned on. Joining a family depends on the email address being verified.
4. *(Optional)* **Authentication → Emails → Templates → Magic Link:** change the subject to something like "Your Christmas Bag sign-in link 🎄".

## Running it locally

The app uses JavaScript modules, so it needs a web server rather than opening the file directly:

```sh
python -m http.server 8000
```

Then open http://localhost:8000. To sign in locally, also add `http://localhost:8000/` to the Redirect URLs.
