# ADR-007: Storage Strategy

**Status:** Accepted  
**Date:** 2026-02-01  
**Deciders:** Engineering Team, Product Owner, DevOps Lead  
**Technical Story:** Horology Document Translation MVP

## Context

The application needs temporary storage for uploaded PDF files, intermediate processing artifacts (page images), and translated output files. The storage solution must handle files up to 100MB, support cleanup after processing, and minimize operational costs for the MVP launch.

### Key Requirements

- Store uploaded PDF files during processing (up to 100MB)
- Store intermediate artifacts (PNG page images at 300 DPI)
- Store final translated output (text files or PDFs)
- Automatic cleanup after processing or timeout (1 hour)
- Support concurrent uploads (up to 10 simultaneous users)
- No long-term persistence needed (ephemeral data)
- Minimal operational cost for MVP
- Simple disaster recovery (no data loss tolerance required)
- Fast read/write access for processing performance

### Technical Constraints

- MVP timeline: 8 weeks
- Expected MVP usage: 10-20 users, ~50-100 documents/month
- Processing duration: ~30 seconds per page
- No user authentication (no user-specific storage accounts)
- Azure Container Apps deployment environment
- Data privacy: Documents deleted after processing (GDPR compliance)

## Decision

We will use **Local File System storage** on the container's ephemeral storage for all temporary files.

### Implementation Details

- **Storage Location:** `/tmp/uploads/{session_id}/` for uploaded PDFs
- **Intermediate Storage:** `/tmp/processing/{job_id}/` for page images
- **Output Storage:** `/tmp/results/{result_id}/` for translated documents
- **Session ID:** UUID v4 generated per upload
- **Cleanup Strategy:**
  - Background task runs every 10 minutes
  - Delete files older than 1 hour
  - Immediate deletion after successful download
- **Disk Space Allocation:** 10 GB ephemeral storage per container instance
- **Monitoring:** Alert if `/tmp` usage exceeds 80%
- **Rejection Policy:** Return HTTP 507 (Insufficient Storage) if disk >90% full

### Directory Structure

```
/tmp/
├── uploads/
│   └── {session_id}/
│       └── {original_filename}.pdf
├── processing/
│   └── {job_id}/
│       ├── page_001.png
│       ├── page_002.png
│       └── page_003.png
└── results/
    └── {result_id}/
        └── {filename}_translated_SR.txt
```

### Cleanup Implementation

```python
import os
import time
from pathlib import Path

async def cleanup_temp_files():
    """Background task to delete files older than 1 hour."""
    while True:
        current_time = time.time()
        retention_seconds = 3600  # 1 hour
        
        for dir_path in ['/tmp/uploads', '/tmp/processing', '/tmp/results']:
            for root, dirs, files in os.walk(dir_path):
                for file in files:
                    file_path = Path(root) / file
                    if current_time - file_path.stat().st_mtime > retention_seconds:
                        file_path.unlink()
                        
        await asyncio.sleep(600)  # Run every 10 minutes
```

## Consequences

### Positive

1. **Zero Cloud Storage Costs:** No monthly fees for Blob Storage, Cosmos DB, or S3
   - **Savings:** ~$20-50/month for low-volume MVP
2. **Simplest Implementation:** Native filesystem operations in Python, no SDK dependencies
3. **Fastest Performance:** Local disk I/O (milliseconds) vs network storage (10-100+ ms)
4. **No Network Dependencies:** Eliminates Azure Storage outages as failure point
5. **Immediate Availability:** No provisioning, configuration, or access key management
6. **GDPR Compliance Built-in:** Automatic deletion ensures no long-term data retention
7. **Development Parity:** Same storage approach in local dev and production
8. **No Authentication Complexity:** No need for storage SAS tokens or managed identity for storage

### Negative

1. **Data Loss on Container Restart:** Files deleted if container crashes or scales down
   - **Mitigation:** Acceptable for MVP; processing completes in minutes
   - **User Impact:** Users must re-upload if container restarts during processing
   - **Likelihood:** Low for Azure Container Apps (stable under normal load)
2. **No Multi-Container Scalability:** Files on Container A not accessible to Container B
   - **Mitigation:** Sticky sessions or single-instance deployment for MVP
   - **Scale Limit:** Max 10 concurrent users fits single instance
3. **Limited Storage Capacity:** 10 GB ephemeral storage cap per container
   - **Mitigation:** Cleanup every 10 minutes; 100 MB × 10 concurrent = 1 GB max usage
   - **Monitoring:** Alert at 8 GB (80% threshold)
4. **No Audit Trail:** Cannot review past uploads or debug historical issues
   - **Mitigation:** Log metadata (filename, size, processing time) to Application Insights
   - **Impact:** Minimal; users can re-upload if issues occur
5. **Disaster Recovery:** Zero backup or recovery capability
   - **Mitigation:** Acceptable; user data is ephemeral by design
   - **User Communication:** Clear messaging that files are not stored long-term

### Risks and Mitigations

**High Priority:**
- **Disk Space Exhaustion:** Simultaneous large uploads (10 × 100 MB = 1 GB) plus processing artifacts
  - **Mitigation:** 
    - Monitor disk usage (alert at 80%)
    - Reject uploads if disk >90% (HTTP 507)
    - Aggressive cleanup (10-minute intervals)
    - Max 10 concurrent uploads enforced

**Medium Priority:**
- **Container Restart During Processing:** User loses in-progress translation
  - **Mitigation:**
    - Frontend detects SSE disconnection and shows retry option
    - Processing < 10 minutes per typical job (low restart window)
    - Document in user messaging: "Processing may fail if service restarts; you can retry"

**Low Priority:**
- **Orphaned Files:** Cleanup task fails or process crashes without cleanup
  - **Mitigation:**
    - Automated 1-hour TTL (belt-and-suspenders)
    - Manual cleanup script for emergency disk recovery
    - Container restart clears `/tmp` automatically

## Alternatives Considered

### Alternative 1: Azure Blob Storage

**Pros:**
- Persistent storage across container restarts
- Unlimited scalability (multi-petabyte capacity)
- Multi-container access (shared storage)
- Audit logs and versioning available
- Geographic redundancy options
- Supports large files (up to 190 TB per blob)

**Cons:**
- **Monthly cost:** ~$0.02/GB + $0.05/10K operations = ~$5-20/month for low usage
  - **Cost at scale:** 100 uploads/month × 50 MB avg = 5 GB × $0.02 = $0.10 storage + $0.50 operations = ~$5/month minimum
- **Complexity:** Requires SDK integration, authentication (Managed Identity or keys)
- **Network latency:** 10-50 ms per operation vs <1 ms for local disk
- **Additional failure point:** Azure Storage outages impact availability
- **Cleanup logic still required:** Must implement blob lifecycle policies or manual deletion
- **Development friction:** Local development requires Azure Storage Emulator or cloud account

**Rejection Rationale:** Cost and complexity not justified for ephemeral data. Performance penalty (network I/O) adds 5-10 seconds to upload/download for 100 MB files. MVP does not require persistence; local storage meets all functional requirements.

### Alternative 2: Azure Cosmos DB

**Pros:**
- Global distribution and high availability
- Automatic indexing and querying
- Strong consistency guarantees
- JSON document storage

**Cons:**
- **Significantly higher cost:** ~$74/month minimum (400 RU/s reserved capacity)
  - **At MVP scale:** Massive overkill for 50-100 documents/month
- **Document size limit:** 2 MB per item (cannot store 100 MB PDFs directly)
  - **Workaround:** Store Blob Storage references in Cosmos (defeats purpose)
- **Wrong use case:** Optimized for structured data, not binary files
- **Querying overhead:** Don't need indexing or queries for temp files

**Rejection Rationale:** Cosmos DB designed for persistent, queryable document storage. Our use case is ephemeral binary file storage. Cost is 10x higher than necessary. Would require Blob Storage anyway for large PDFs, making Cosmos redundant.

### Alternative 3: PostgreSQL (Azure Database or Container)

**Pros:**
- Relational structure for metadata tracking
- BYTEA column for binary storage (up to 1 GB)
- ACID transactions
- Query capabilities for analytics

**Cons:**
- **Cost:** ~$35/month for Basic tier Azure Database
- **Complexity:** Schema design, connection pooling, migrations
- **Performance:** Binary storage in DB slower than filesystem (serialization overhead)
- **BYTEA limitations:** 1 GB max per row, inefficient for large files
- **Not designed for files:** Databases excel at structured data, not binary blobs

**Rejection Rationale:** PostgreSQL is overkill for temporary file storage. Optimized for transactional data and queries, not binary file I/O. Cost and complexity unjustified when we don't need persistence or relational queries.

### Alternative 4: Hybrid (Local + Blob Storage)

**Approach:**
- Upload to local filesystem for fast processing
- Copy to Blob Storage for persistence after processing
- Cleanup local files immediately

**Pros:**
- Fast processing (local disk)
- Optional long-term storage (Blob)
- Best of both worlds for performance + persistence

**Cons:**
- **Added complexity:** Two storage systems to manage
- **Doubled write operations:** Local + Blob for every file
- **Unclear value:** What's the use case for persistent storage?
  - MVP explicitly excludes long-term storage
  - Users download immediately after translation
- **Cost for unused feature:** Paying for Blob Storage "just in case"

**Rejection Rationale:** Adds complexity without clear benefit for MVP. If we don't need persistence (we don't), why pay for it? YAGNI (You Aren't Gonna Need It) principle applies. Revisit post-MVP if users request translation history feature.

## Related Decisions

- **ADR-004:** Progress Tracking (SSE connection stability important due to potential container restarts)
- **ADR-008:** Sequential Processing (single-instance deployment aligns with local storage)
- Future decision needed if scaling beyond 10 concurrent users (may require shared storage)

## References

- [Azure Container Apps Ephemeral Storage](https://learn.microsoft.com/azure/container-apps/storage-mounts)
- [PRD: Storage Strategy (MVP)](../prd.md#storage-strategy-mvp)
- [GDPR Data Retention Requirements](https://gdpr-info.eu/issues/right-to-be-forgotten/)

## Post-MVP Considerations

**When to Revisit:**
- **User growth >50 concurrent users:** Local storage limits scalability
- **Translation history feature requested:** Requires persistent storage
- **Multi-region deployment:** Blob Storage provides geo-replication
- **Regulatory audit requirements:** Need immutable storage logs

**Migration Path:**
- Abstract storage behind interface (`StorageProvider`)
- Implement `BlobStorageProvider` alongside `LocalStorageProvider`
- Feature flag to toggle storage backend
- Gradual migration with monitoring

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-01 | Engineering Team | Initial decision |
