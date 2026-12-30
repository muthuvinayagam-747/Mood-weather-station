# Mood Weather Station — AI-Based Sentence Mood Detection System

> **Discover the weather inside your words.**

Mood Weather Station is a full-stack academic web application that analyzes an ordinary English sentence using a trained **TF-IDF + Multinomial Naive Bayes** machine learning classifier and presents the predicted emotional mood as a corresponding weather condition.

All mood predictions, class probabilities, confidence scores, and contributing-word explanations are computed directly by the backend machine learning model trained on a labelled CSV dataset at server startup—no external LLM API or hardcoded keyword rules are used.

---

## 1. Objectives

- Demonstrate end-to-end integration of a **React frontend**, **Node.js/Express REST API**, **labelled CSV dataset**, and **classical NLP machine learning pipeline**.
- Classify arbitrary English sentences into **seven distinct mood categories**, each paired with a weather condition, emoji, description, and soft visual theme.
- Provide interpretable predictions showing **posterior probability distribution**, **confidence score**, and **inline highlighted words** that shifted the classifier toward the predicted class.
- Evaluate generalization honestly using a **reproducible stratified train/test split** (80/20) reporting accuracy, precision, recall, F1-score, and confusion matrix.

---

## 2. Mood-to-Weather Mapping

| Mood | Weather Condition | Icon | Description |
| :--- | :--- | :---: | :--- |
| **Happy** | Sunny | ☀️ | Warm, cheerful energy radiating through your words. |
| **Sad** | Rainy | 🌧️ | Reflective and heavy-hearted tones like steady rain. |
| **Angry** | Thunderstorm | ⛈️ | Sharp frustration and intense tension like rolling thunderheads. |
| **Excited** | Bright Sunny | 🌈 | High-spirited enthusiasm and anticipation bursting forward. |
| **Calm** | Partly Cloudy | 🌤️ | Balanced, peaceful clarity with unhurried phrasing. |
| **Bored** | Foggy | 🌫️ | Low energy and unengaged detachment like morning haze. |
| **Fearful** | Stormy | 🌩️ | Apprehension, worry, and uneasy uncertainty like approaching winds. |

---

## 3. Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite
- **Backend**: Node.js, Express 4, TypeScript (`tsx`)
- **Machine Learning**: Pure TypeScript **TF-IDF Vectorizer** & **Multinomial Naive Bayes** classifier (no external LLM dependency)
- **Dataset**: Original labelled CSV file (`server/data/train.csv`)
- **API**: REST JSON endpoints (`POST /analyze`, `GET /health`, `GET /api/model-info`)

---

## 4. System Architecture

```text
mood-weather-station/
├── index.html                    # App metadata & typography
├── package.json                  # Scripts for dev, build, start, and evaluate
├── server.ts                     # Express entry point (trains model on startup)
├── server/
│   ├── moodConfig.ts             # Canonical 7 mood definitions & weather colors
│   ├── data/
│   │   └── train.csv             # 210 labelled sentences (189 core + 21 student)
│   ├── model/
│   │   ├── preprocess.ts         # Cleaning, stopwords, stemming, negation tokens
│   │   ├── tfidf.ts              # Smooth TF-IDF vectorizer with L2 normalization
│   │   ├── classifier.ts         # Multinomial Naive Bayes + evaluation split
│   │   └── evaluate.ts           # Standalone CLI evaluation report
│   └── routes/
│       └── analyze.ts            # POST /analyze and GET /model-info routes
└── src/
    ├── App.tsx                   # Main app shell & API integration
    ├── index.css                 # Tailwind v4 tokens & animations
    ├── types.ts                  # Shared TypeScript interfaces
    ├── data/
    │   └── moods.ts              # UI metadata & unseen example sentences
    └── components/
        ├── Header.tsx            # 3-zone navigation bar
        ├── MoodInputCard.tsx     # Input box, validation, examples, Analyze/Clear
        ├── ResultDisplay.tsx     # Weather card, word highlights, probability bars
        ├── MoodAtlas.tsx         # Interactive gallery of all 7 moods
        ├── HistoryPanel.tsx      # Session analysis history & clear button
        └── ModelInfoSection.tsx  # Pipeline overview, metrics & confusion matrix
```

---

## 5. Machine Learning Workflow

1. **Text Preprocessing (`server/model/preprocess.ts`)**:
   - Converts text to lowercase and normalizes apostrophes.
   - Expands common English contractions (`can't` → `cannot`, `i'm` → `i am`, etc.).
   - Removes punctuation and non-alphabetic characters.
   - Filters function words and neutral temporal filler words while preserving negation words (`not`, `no`, `never`, `cannot`, `barely`, `hardly`).
   - Applies lightweight emotion-aware stemming so related forms share evidence (e.g., `excited`/`excitement`, `terrified`/`terrifies`, `happiness`/`happy`).
   - Generates short-range negation bigrams (e.g., `not_happy`).

2. **TF-IDF Feature Extraction (`server/model/tfidf.ts`)**:
   - Builds the vocabulary strictly from the training documents to avoid data leakage.
   - Applies sublinear term frequency scaling: $\text{tf}' = 1 + \ln(\text{tf})$.
   - Computes smooth inverse document frequency: $\text{idf}(t) = \ln\left(\frac{1 + N}{1 + \text{df}(t)}\right) + 1$.
   - Normalizes each document vector to unit L2 length.

3. **Multinomial Naive Bayes Classifier (`server/model/classifier.ts`)**:
   - Estimates class log-priors $\log P(c)$ and Laplace-smoothed word log-likelihoods $\log P(t \mid c)$ with smoothing factor $\alpha = 0.2$.
   - Scores unseen inputs via log-posterior summation and converts scores to normalized probabilities using numerically stable **log-sum-exp softmax**.
   - Computes **feature contribution scores** as the TF-IDF weighted difference between the predicted class log-likelihood and the mean log-likelihood of the other six classes.

4. **Stratified Train/Test Evaluation**:
   - Uses a deterministic **Mulberry32 PRNG (seed `42`)** for a reproducible stratified **80/20 split** (`168 train / 42 test`, 6 held-out sentences per mood).
   - Reports exact held-out **Accuracy**, **Macro/Weighted Precision, Recall, F1-Score**, and the **7×7 Confusion Matrix**.
   - After computing held-out metrics, the serving model is trained on all 210 labelled sentences for maximum runtime coverage.

---

## 6. Dataset Information

- File: `server/data/train.csv`
- Schema: `id,text,mood,source`
- Total sentences: **210** (balanced: **30 per mood**)
  - `core`: **189** original curated example sentences (27 per mood)
  - `student`: **21** separately marked student-written sentences (3 per mood)

### Latest Held-Out Test Evaluation (`npm run evaluate`)

- Split: **168 train / 42 held-out test** (seed `42`)
- **Accuracy**: `83.33%`
- **Macro Precision**: `84.39%`
- **Macro Recall**: `83.33%`
- **Macro F1-Score**: `82.96%`

---

## 7. API Reference

### `GET /health`

Returns server readiness and trained model status.

```json
{
  "status": "ok",
  "modelTrained": true,
  "categories": 7,
  "totalSamples": 210,
  "vocabularySize": 682,
  "uptimeSeconds": 12
}
```

### `POST /analyze`

Analyzes a sentence and returns the predicted mood, weather mapping, confidence, probability distribution, and contributing words.

**Request:**

```json
{
  "text": "I am really excited about my new achievement!"
}
```

**Response (`200 OK`):**

```json
{
  "text": "I am really excited about my new achievement!",
  "mood": "Excited",
  "weather": "Bright Sunny",
  "emoji": "🌈",
  "description": "High-spirited enthusiasm and anticipation bursting forward like sunlight after rain.",
  "confidence": 0.985,
  "explanation": "Words that strongly shifted the Naive Bayes probability toward Excited (Bright Sunny): \"achievement\", \"excited\", \"new\".",
  "contributingWords": [
    { "word": "achievement", "score": 1.12, "tfidf": 0.65, "isBigram": false },
    { "word": "excited", "score": 0.94, "tfidf": 0.58, "isBigram": false }
  ],
  "highlightWords": ["achievement", "excited", "new"],
  "probabilities": [
    { "mood": "Excited", "weather": "Bright Sunny", "emoji": "🌈", "probability": 0.985 },
    { "mood": "Happy", "weather": "Sunny", "emoji": "☀️", "probability": 0.008 }
  ],
  "matchedTokenCount": 3,
  "unknownTokenCount": 0
}
```

**Error Handling:**
- `400 Bad Request` — Empty input, non-string `text`, malformed JSON, fewer than 2 characters, no alphabetic characters, or exceeding 500 characters.
- `404 Not Found` — Unknown `/api/*` endpoint.
- `500 Internal Server Error` — Unexpected backend failure.

### `GET /api/model-info`

Returns dataset summary counts, pipeline configuration, per-class held-out metrics, and the 7×7 confusion matrix rendered in the **How the Model Works** section of the UI.

---

## 8. Installation & Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Run the standalone ML evaluation report
npm run evaluate

# 3. Start the full-stack app (Express API + Vite frontend on port 3000)
npm run dev

# 4. Build for production
npm run build

# 5. Start the production server
npm start
```

Open `http://localhost:3000` in your browser.

---

## 9. Testing Procedure

1. **Model Evaluation**: Run `npm run evaluate` to verify the stratified 80/20 held-out test metrics and inspect any misclassified test rows.
2. **Type Check & Build**: Run `npm run lint` and `npm run build` to verify TypeScript safety and Vite production bundling.
3. **API Smoke Tests**:
   - `GET /health` returns HTTP `200` with `modelTrained: true`.
   - `POST /analyze` with empty text `{ "text": "   " }` returns HTTP `400`.
   - `POST /analyze` with text over 500 characters returns HTTP `400`.
   - `POST /analyze` with unseen sentences covering all seven moods returns accurate weather predictions and summed probabilities equal to `1.0`.
4. **End-to-End UI Testing**:
   - Submit sentences using the **Analyze Mood** button and `Ctrl+Enter`.
   - Verify loading state, error alert state, empty state, and result weather theme transitions.
   - Verify session history records new predictions, reloads prior results on click, and clears cleanly via **Clear History**.
   - Inspect **How the Model Works** tabs (`Pipeline`, `Test Metrics`, `Confusion Matrix`) to confirm live backend metrics load properly.
