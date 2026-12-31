-- Team App Phase 0: allow a job to have multiple Worker assignments.
-- Existing assignment rows are preserved; only the one-assignment-per-job
-- unique index created by the December 28 job-claim migration is removed.
DROP INDEX IF EXISTS "JobAssignment_jobId_key";
