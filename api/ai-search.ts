import type { VercelRequest, VercelResponse } from '@vercel/node'

/*
 * Serverless function: turns a natural-language wish into structured search
 * FILTERS through an LLM. The LLM never invents an event; it only produces
 * filters, which are then applied to the real Paris API.
 *
 * The OpenAI key lives ONLY here, on the server (Vercel env variable
 * OPENAI_API_KEY). Without a key the function answers `not_configured`: the
 * front end degrades gracefully and the deployment works without any secret.
 */

// Must stay in sync with src/features/events/constants.ts (CATEGORIES).
const CATEGORIES = [
  'Concert',
  'Festival',
  'Exposition',
  'Théâtre',
  'Spectacle',
  'Danse',
  'Cinéma',
  'Atelier',
  'Visite guidée',
  'Balade urbaine',
  'Conférence',
  'Animation',
  'Brocante',
  'Loisirs',
]

const SYSTEM_PROMPT = `Tu es l'assistant de « Parici », un moteur de recherche d'événements culturels à Paris.
Ta tâche : traduire l'envie de l'utilisateur en FILTRES de recherche structurés.
Tu n'inventes JAMAIS d'événement, tu ne renvoies que des filtres.

Réponds UNIQUEMENT par un objet JSON valide, sans texte autour, avec ces clés :
- "q": chaîne de mots-clés libres en français pour la recherche plein texte (ex. "jazz", "impressionnisme"), ou "" si rien de pertinent.
- "category": UNE catégorie EXACTEMENT parmi : ${CATEGORIES.join(', ')}. Sinon "".
- "price": "all", "gratuit" ou "payant".
- "arrondissement": un entier de 1 à 20, ou null si non précisé.
- "explanation": une phrase courte en français décrivant la recherche traduite (ex. "Concerts gratuits dans le 11e arrondissement").`

interface AiFilters {
  q: string
  category: string
  price: 'all' | 'gratuit' | 'payant'
  arrondissement: number | null
}

/** Never trust the LLM: every value is clamped to the domain. */
function sanitizeFilters(raw: Record<string, unknown>): AiFilters {
  const price =
    raw.price === 'gratuit' || raw.price === 'payant' ? raw.price : 'all'

  const category =
    typeof raw.category === 'string' && CATEGORIES.includes(raw.category)
      ? raw.category
      : ''

  const arrValue = Number(raw.arrondissement)
  const arrondissement =
    Number.isInteger(arrValue) && arrValue >= 1 && arrValue <= 20
      ? arrValue
      : null

  const q = typeof raw.q === 'string' ? raw.q.slice(0, 120).trim() : ''

  return { q, category, price, arrondissement }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'method_not_allowed' })
    return
  }

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    // No key configured: the front end shows a dedicated message.
    res.status(200).json({ ok: false, reason: 'not_configured' })
    return
  }

  const body = req.body as { prompt?: unknown } | undefined
  const prompt =
    typeof body?.prompt === 'string' ? body.prompt.slice(0, 400).trim() : ''
  if (!prompt) {
    res.status(400).json({ ok: false, reason: 'empty_prompt' })
    return
  }

  try {
    const completion = await fetch(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: prompt },
          ],
        }),
      },
    )

    if (!completion.ok) {
      res.status(502).json({ ok: false, reason: 'upstream_error' })
      return
    }

    const data = (await completion.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const content = data.choices?.[0]?.message?.content
    if (typeof content !== 'string') {
      res.status(502).json({ ok: false, reason: 'upstream_error' })
      return
    }

    const parsed = JSON.parse(content) as Record<string, unknown>
    const explanation =
      typeof parsed.explanation === 'string' ? parsed.explanation : null

    res
      .status(200)
      .json({ ok: true, filters: sanitizeFilters(parsed), explanation })
  } catch {
    res.status(502).json({ ok: false, reason: 'upstream_error' })
  }
}
