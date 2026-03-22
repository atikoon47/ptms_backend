# 🚀 PTMS Quick Start (UAT Version)

### 1. Database Setup (PostgreSQL)
Run these commands to initialize the schema and seed UAT data:

```bash
# 1. Create Tables (Schema)
psql -U postgres -d ptms_db -f ptms_schema_utf8.sql

# 2. Seed UAT Complete Data (Users, Profiles, Plans, Videos)
psql -U postgres -d ptms_db -f ptms_UAT.sql
```

### 2. Start Services (3 separate terminals)

**Terminal 1: AI Service (FastAPI)**
```bash
cd ptms/ai_service
venv\Scripts\activate
python main.py
```

**Terminal 2: Backend (NestJS)**
```bash
cd ptms
npm run start:dev
```

**Terminal 3: Frontend (React)**
```bash
cd PTMS_Frontend/frontend
npm run dev
```

### 3. Test Login
Open browser: **http://localhost:5173**

**Common Password for all accounts:** `1234`

| Role | Username | Main Action |
|------|----------|-------------|
| **PT** | `pt_somchai` | Manage patients & review videos |
| **Patient** | `patient_bob` | View exercises & upload videos |
| **Admin** | `admin` | Overall system management |

---
**💡 Tips:**
- Ensure `.env` in `ptms/` directory contains `AI_SERVICE_URL=http://localhost:8000`
- If you have already seeded data once but wish to reset, simply rerun the two commands in Step 1.
