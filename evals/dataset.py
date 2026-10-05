"""Representative evaluation dataset of 25 diverse real-world content briefs."""

from dataclasses import dataclass
from typing import Literal

PlatformType = Literal["linkedin", "twitter", "medium", "newsletter"]


@dataclass(frozen=True)
class EvalBrief:
    id: str
    topic: str
    category: str
    platform: PlatformType
    brief: str


DATASET: list[EvalBrief] = [
    # --- LinkedIn (Tech Leadership, Architecture, Systems, Career) ---
    EvalBrief(
        id="eval-01",
        topic="Postgres vs DynamoDB / NoSQL Tradeoffs",
        category="Distributed Systems",
        platform="linkedin",
        brief=(
            "Share an engineering perspective on when early-stage startups prematurely "
            "reach for NoSQL like DynamoDB and regret the query inflexibility, vs when Postgres "
            "with JSONB or partitioning is all you need up to 10M rows. Include practical advice on "
            "migration costs and schema evolution."
        ),
    ),
    EvalBrief(
        id="eval-02",
        topic="Why Most AI Agents Fail in Production",
        category="AI Engineering",
        platform="linkedin",
        brief=(
            "Discuss why 90% of autonomous AI agent demos fail when deployed to production. "
            "Highlight compounding error rates in multi-step loops, lack of deterministic validation "
            "guardrails, cost/latency explosions, and why constrained state machines beat unbounded autonomy."
        ),
    ),
    EvalBrief(
        id="eval-03",
        topic="Staff Engineer Promotion Realities",
        category="Career / Leadership",
        platform="linkedin",
        brief=(
            "Explain the difference between Senior and Staff Engineer mindsets. It's not about writing "
            "twice as much code or knowing esoteric syntax; it's about organizational leverage, finding "
            "the problems no one is looking at, saying 'no' to over-engineering, and mentorship."
        ),
    ),
    EvalBrief(
        id="eval-04",
        topic="Database Connection Pooling & PgBouncer Failures",
        category="Backend Performance",
        platform="linkedin",
        brief=(
            "Break down a real incident where serverless functions exhausted Postgres connection limits. "
            "Explain how connection pooling (PgBouncer in transaction mode vs session mode) solves this, "
            "and what pitfalls to look out for with prepared statements."
        ),
    ),
    EvalBrief(
        id="eval-05",
        topic="The Hidden Cost of Microservices for Small Teams",
        category="Software Architecture",
        platform="linkedin",
        brief=(
            "Argue why modular monoliths remain the superior choice for teams under 50 engineers. "
            "Detail the hidden tax of distributed tracing, eventual consistency bugs, shared library drift, "
            "and network latency."
        ),
    ),
    EvalBrief(
        id="eval-06",
        topic="Rethinking Code Reviews: Speed vs Pedantry",
        category="Engineering Culture",
        platform="linkedin",
        brief=(
            "Address how nitpicking in PR reviews slows shipping down to a crawl. Propose a culture where "
            "formatters and linters handle styling, PRs stay under 250 lines, and reviewers focus on architecture, "
            "data contracts, and failure modes."
        ),
    ),

    # --- X / Twitter (Punchy Threads, High Signal, Hot Takes) ---
    EvalBrief(
        id="eval-07",
        topic="Redis as More Than a Cache",
        category="Backend Architecture",
        platform="twitter",
        brief=(
            "Write an engaging technical thread breaking down 5 Redis data structures most developers "
            "never use: HyperLogLog for unique visitors, Sorted Sets for rate limiting, Redis Streams for lightweight pub/sub, "
            "Bitmaps for daily active user tracking, and Geospatial indexes."
        ),
    ),
    EvalBrief(
        id="eval-08",
        topic="How Raft Consensus Actually Works",
        category="Distributed Systems",
        platform="twitter",
        brief=(
            "A visual, intuitive thread explaining the Raft consensus algorithm: Leader Election, "
            "Log Replication, and Safety (handling split votes and network partitions). Make distributed "
            "consensus understandable in under 6 tweets."
        ),
    ),
    EvalBrief(
        id="eval-09",
        topic="Prompt Engineering vs Fine-Tuning in 2026",
        category="AI Engineering",
        platform="twitter",
        brief=(
            "Thread dissecting when to use Few-Shot Prompting, RAG, or Fine-Tuning/LoRA. "
            "Give clear decision heuristics based on dataset size, latency budget, domain specificity, and cost."
        ),
    ),
    EvalBrief(
        id="eval-10",
        topic="10 Linux Terminal Tricks Senior Devs Use Every Day",
        category="Developer Productivity",
        platform="twitter",
        brief=(
            "Punchy thread sharing 10 modern CLI tools and shortcuts: ripgrep (rg), fd, fzf, jq, "
            "tmux session recovery, strace for diagnosing hung processes, and reverse-i-search tricks."
        ),
    ),
    EvalBrief(
        id="eval-11",
        topic="Cache Invalidation Strategies (Cache-Aside, Write-Through, Write-Behind)",
        category="System Design",
        platform="twitter",
        brief=(
            "Explain the three classic caching patterns with diagrams/ASCII art: Cache-Aside, Write-Through, "
            "and Write-Behind. Detail the pros, cons, and classic thundering herd / cache stampede problems."
        ),
    ),
    EvalBrief(
        id="eval-12",
        topic="Why Thompson Sampling Beats Epsilon-Greedy in Production",
        category="Machine Learning / Bandits",
        platform="twitter",
        brief=(
            "Explain the multi-armed bandit explore/exploit dilemma. Contrast epsilon-greedy's blind random exploration "
            "with Thompson Sampling's uncertainty-aware Bayesian posterior draws. Keep it intuitive and grounded in A/B testing."
        ),
    ),

    # --- Medium (In-Depth Technical Guides & Deep Dives) ---
    EvalBrief(
        id="eval-13",
        topic="Building an Idempotent Payment Processing Webhook Handler",
        category="FinTech / Backend",
        platform="medium",
        brief=(
            "A comprehensive guide to designing zero-loss, exactly-once payment webhook handlers with Stripe/PayPal. "
            "Cover signature verification, database unique constraints on idempotency keys, atomic transitions, "
            "exponential backoff retries, and dead letter queues."
        ),
    ),
    EvalBrief(
        id="eval-14",
        topic="Demystifying Vector Databases: HNSW vs IVF-PQ Explained",
        category="AI / Search",
        platform="medium",
        brief=(
            "Deep dive into how vector databases index high-dimensional embeddings for nearest neighbor search. "
            "Explain Hierarchical Navigable Small World (HNSW) graphs vs Inverted File with Product Quantization (IVF-PQ), "
            "comparing recall, memory footprint, and query latency."
        ),
    ),
    EvalBrief(
        id="eval-15",
        topic="Zero-Downtime Database Migrations: The Expand and Contract Pattern",
        category="DevOps / Databases",
        platform="medium",
        brief=(
            "Detailed architectural walkthrough on renaming columns and changing data types in production Postgres without locks "
            "or downtime. Step-by-step: add nullable column, dual-write in application, backfill in batches, switch reads, remove old column."
        ),
    ),
    EvalBrief(
        id="eval-16",
        topic="Understanding the Python GIL & Free-Threaded Python 3.13+",
        category="Python Internals",
        platform="medium",
        brief=(
            "Examine what the Global Interpreter Lock (GIL) actually protected (reference counting memory safety), "
            "why prior attempts to remove it slowed single-threaded performance, and how PEP 703 implemented biased reference counting "
            "and immortal objects to enable true multi-core Python."
        ),
    ),
    EvalBrief(
        id="eval-17",
        topic="Evaluating LLMs Rigorously: Beyond LLM-as-a-Judge Vibes",
        category="AI Engineering / MLOps",
        platform="medium",
        brief=(
            "A critical guide for AI teams moving from anecdotal vibe-checks to scientific evaluation. "
            "Covers deterministic assertions (regex, schema, length), calibrated pairwise LLM judges with positional swapping, "
            "human-in-the-loop audit sampling, and tracking regression in CI."
        ),
    ),
    EvalBrief(
        id="eval-18",
        topic="Designing a Distributed Rate Limiter with Sliding Window Counter",
        category="System Design",
        platform="medium",
        brief=(
            "Step-by-step system design for a high-throughput API rate limiter. Compare Token Bucket, Leaky Bucket, "
            "Fixed Window, and Sliding Window Counter. Show how Redis Lua scripts guarantee atomicity without distributed lock overhead."
        ),
    ),

    # --- Newsletter (Curated, Practical, Direct Reader Value) ---
    EvalBrief(
        id="eval-19",
        topic="The Modern AI Engineer Tech Stack in 2026",
        category="Tech Trends",
        platform="newsletter",
        brief=(
            "A weekly issue breaking down the core tools every AI engineer needs today: LiteLLM for routing, "
            "Langfuse/Arize for observability, Pydantic for structured outputs, Qdrant/pgvector for RAG, and eval harnesses. "
            "Include practical takeaways on what's hype vs what's battle-tested."
        ),
    ),
    EvalBrief(
        id="eval-20",
        topic="Lessons from Debugging Memory Leaks in Asyncio Services",
        category="Engineering Case Study",
        platform="newsletter",
        brief=(
            "Personal reflection and diagnostic checklist for tracking down memory leaks in long-running Python asyncio workers: "
            "unbounded background tasks, global object caches without TTL, circular references holding coroutine frames, and using tracemalloc."
        ),
    ),
    EvalBrief(
        id="eval-21",
        topic="How to Write Clean Technical RFCs That Get Approved",
        category="Engineering Communication",
        platform="newsletter",
        brief=(
            "Actionable template and guidelines for writing Request for Comments (RFC) design docs that build engineering alignment. "
            "Emphasize starting with non-goals, detailing 2-3 evaluated alternatives, addressing migration/rollback plans, and keeping it under 4 pages."
        ),
    ),
    EvalBrief(
        id="eval-22",
        topic="Observability vs Monitoring: What Really Matters in Incident Triage",
        category="SRE / Production",
        platform="newsletter",
        brief=(
            "Clarify why dashboards and alerts are not enough when complex distributed failures occur. "
            "Focus on high-cardinality structured logging, OpenTelemetry distributed traces, and asking arbitrary questions about unknown-unknowns."
        ),
    ),
    EvalBrief(
        id="eval-23",
        topic="Cold Starts in Serverless: Causes, Measurements, and Mitigations",
        category="Cloud Infrastructure",
        platform="newsletter",
        brief=(
            "An issue covering AWS Lambda and Google Cloud Run container cold starts: JVM/Python runtime initialization vs Go/Rust binaries, "
            "VPC attachment overhead, connection pool re-establishment, and provisioned concurrency economics."
        ),
    ),
    EvalBrief(
        id="eval-24",
        topic="The Fallacy of 100% Test Coverage",
        category="Software Testing",
        platform="newsletter",
        brief=(
            "Explain why chasing 100% test coverage leads to fragile mock-heavy test suites that test implementation details instead of behavior. "
            "Argue for high-confidence integration tests, property-based testing, and contract testing over mindless line coverage."
        ),
    ),
    EvalBrief(
        id="eval-25",
        topic="Securing LLM Apps Against Prompt Injections and SSRF",
        category="Security / AI",
        platform="newsletter",
        brief=(
            "Essential security practices for production LLM systems: indirect prompt injections via untrusted web scrapes, "
            "SSRF risks in agentic tool execution, egress firewalls, strict JSON schema output validation, and dual-LLM supervisor architectures."
        ),
    ),
]
