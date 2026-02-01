# ADR-001: Translation Service Selection

**Status:** Accepted  
**Date:** 2026-02-01  
**Deciders:** Engineering Team, Product Owner  
**Technical Story:** Horology Document Translation MVP

## Context

The document translation application needs to translate English technical documents (particularly horology-related content) to Serbo-Croatian while maintaining accuracy of domain-specific terminology. We evaluated three primary approaches:

1. **Azure AI Translator** - Microsoft's dedicated translation service
2. **Azure OpenAI GPT-4o** - Large language model with translation capabilities
3. **Hybrid approach** - Azure AI Translator with GPT-4o for terminology enhancement

### Key Requirements

- Accurate translation of specialized horology terminology (escapement, tourbillon, chronograph, etc.)
- Preserve text structure (paragraphs, lists, formatting)
- Support for Serbo-Croatian Latin script
- Handle technical specifications and numerical values correctly
- MVP timeline: 8 weeks, sequential processing acceptable
- No authentication system (IP-based rate limiting only)

### Technical Constraints

- Local file storage only (no persistent cloud storage)
- Sequential page processing (no parallelization in MVP)
- Target: <10 seconds per page for translation
- Integration with existing Azure infrastructure
- FastAPI backend with LangChain agent framework

## Decision

We will use **Azure OpenAI GPT-4o** as the primary and sole translation service for the MVP.

### Implementation Details

- **Model:** GPT-4o deployment on Azure OpenAI
- **Integration:** LangChain Translation Agent with custom tool wrapper
- **Domain Prompting:** System prompt with 100+ horology term examples
- **Temperature:** 0.3-0.5 for consistent translations
- **Script:** Explicitly prompt for Serbo-Croatian Latin script
- **API Version:** 2024-08-01-preview
- **Authentication:** Managed Identity in production, API key for local development

### System Prompt Strategy

```python
system_prompt = """
You are a specialized translator for horology (watchmaking and timekeeping) 
documentation from English to Serbo-Croatian (Latin script). Maintain technical 
accuracy for specialized terms:
- Movement components: escapement → eskapa, balance wheel → zamajac
- Complications: tourbillon → turbion, chronograph → hronograf
- Materials: sapphire crystal → safirno staklo
Preserve formatting, numerical specifications, and technical precision.
"""
```

## Consequences

### Positive

1. **Domain Accuracy:** GPT-4o's reasoning capabilities enable context-aware translation of horology terms, better than dictionary-based translation services
2. **Flexibility:** Easy to refine translations through prompt engineering without retraining models
3. **Unified Stack:** Single Azure platform for both translation and orchestration (reduce vendor dependencies)
4. **Text Preservation:** GPT-4o maintains document structure naturally without explicit formatting rules
5. **Rapid Iteration:** Few-shot learning allows quick term glossary updates during beta testing
6. **Cost Efficiency:** Pay-per-token pricing aligns with MVP usage (no minimum commitments)
7. **Future Extensibility:** Same model can support additional language pairs post-MVP

### Negative

1. **Token Costs:** ~1500-2500 tokens per page, more expensive than Azure AI Translator at scale
   - **Mitigation:** Acceptable for MVP with limited users; monitor costs via Azure Cost Management
2. **Rate Limiting Risk:** TPM/RPM quotas may throttle high concurrency
   - **Mitigation:** Request adequate quota (10K TPM minimum); implement retry logic with exponential backoff
3. **Consistency Variability:** Small variations possible between runs even with low temperature
   - **Mitigation:** Temperature 0.3-0.5 minimizes variance; test with same documents for consistency validation
4. **Content Filter False Positives:** Azure OpenAI content filters may flag benign technical terms
   - **Mitigation:** Test with horology corpus during development; fallback to partial translation with notice
5. **API Dependency:** Single point of failure if Azure OpenAI experiences outage
   - **Mitigation:** Comprehensive retry logic; post-MVP consider hybrid approach with fallback
6. **No Offline Mode:** Requires active internet connection and API access
   - **Mitigation:** Acceptable for cloud-hosted application; not a mobile or offline use case

### Risks and Mitigations

**High Priority:**
- **Translation Quality:** UAT with horology experts required (target: ≥4.0/5.0 accuracy rating)
  - Test with 50-100 verified term pairs
  - Iterate on system prompt based on expert feedback
- **Cost Overruns:** Monitor token usage via Application Insights
  - Set budget alerts at 80% threshold
  - Implement per-user daily limits if needed (100 pages/day)

**Medium Priority:**
- **Rate Limit Throttling:** Respect `retry-after` headers on 429 responses
  - Max 3 retries with exponential backoff (1s, 2s, 4s)
  - Return HTTP 503 to user after retries exhausted

## Alternatives Considered

### Alternative 1: Azure AI Translator

**Pros:**
- Lower cost per character (~$0.01 per page vs $0.05-0.10 for GPT-4o)
- Dedicated translation service, highly optimized for throughput
- Predictable latency and pricing
- Built-in glossary support for custom terminology

**Cons:**
- Limited domain adaptation without custom models (requires paid tier and training data)
- Dictionary-based translation lacks contextual understanding of horology terms
- Custom glossary creation requires manual term curation upfront (delays MVP)
- Less flexible for rapid term iteration during beta testing
- Separate API integration increases complexity (two services vs one)

**Rejection Rationale:** Domain accuracy is the primary success criterion. Azure AI Translator's dictionary-based approach is insufficient for nuanced horology terminology without significant upfront glossary work, which conflicts with 8-week MVP timeline.

### Alternative 2: Hybrid Approach (Azure AI Translator + GPT-4o)

**Approach:**
- Use Azure AI Translator for bulk translation (cost efficiency)
- Post-process with GPT-4o to fix horology terms (accuracy)

**Pros:**
- Lower translation costs for non-domain text
- Leverage strengths of both services
- Fallback option if one service fails

**Cons:**
- Increased complexity: two API integrations, error handling for both
- Additional latency: two sequential API calls per page
- Harder to debug: which service caused translation issues?
- Term identification logic required: how to detect horology terms for post-processing?
- Partial failures more complex: rollback strategy needed
- MVP timeline risk: integration and testing overhead

**Rejection Rationale:** Added complexity outweighs cost benefits for MVP with limited scale. Sequential dual-API approach increases processing time beyond target (<30s/page total). Revisit post-MVP if costs exceed budget.

### Alternative 3: Fine-tuned GPT-3.5 or GPT-4

**Approach:**
- Fine-tune smaller model on English-Serbo-Croatian horology corpus

**Pros:**
- Lower token costs than GPT-4o
- Specialized domain model
- Potentially more consistent translations

**Cons:**
- Requires large parallel corpus (1000+ document pairs) - not available
- Weeks of fine-tuning time - conflicts with 8-week MVP
- Higher upfront cost for training
- Less flexible: prompt changes require retraining
- Azure OpenAI fine-tuning quota approval needed

**Rejection Rationale:** Insufficient parallel corpus and training time incompatible with MVP timeline. Zero-shot GPT-4o with few-shot prompting is faster and more flexible.

## Related Decisions

- **ADR-002:** OCR Service selection (Mistral Document AI)
- **ADR-003:** Agent Architecture (LangChain 3-agent system)
- **ADR-004:** Progress Tracking (Server-Sent Events)

## References

- [Azure OpenAI GPT-4o Documentation](https://learn.microsoft.com/azure/ai-services/openai/)
- [PRD Section: Feature 5 - Translation with Azure OpenAI GPT-4o](../prd.md#feature-5-translation-with-azure-openai-gpt-4o)
- [Horology Terminology Examples](../prd.md#a-horology-terminology-examples)
- [Translation Agent Implementation](../prd.md#langchain-agent-architecture)

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-01 | Engineering Team | Initial decision |
