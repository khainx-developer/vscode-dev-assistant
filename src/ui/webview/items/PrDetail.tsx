import type { PullRequestSummary } from '../../../shared/githubTypes';
import { relativeTime } from '../shared/time';
import { Chip } from '../components/Chip';
import { humanComments } from './itemModel';

export interface PrDetailProps {
  pr: PullRequestSummary;
  now: number;
}

export function PrDetail({ pr, now }: PrDetailProps) {
  const comments = humanComments(pr.comments);
  const reviews = (pr.reviews || []).filter((review) => review.state !== 'PENDING');

  return (
    <>
      {reviews.length ? (
        <section>
          <h4>Reviews</h4>
          <div class="chips">
            {reviews.map((review) => (
              <Chip
                key={`${review.author}-${review.submittedAt}`}
                label={`${review.author}: ${review.state.replace(/_/g, ' ').toLowerCase()}`}
                tone={review.state === 'APPROVED' ? 'success' : review.state === 'CHANGES_REQUESTED' ? 'danger' : 'neutral'}
              />
            ))}
          </div>
        </section>
      ) : null}
      <section>
        <h4>Latest comments ({comments.length})</h4>
        {comments.length ? (
          comments.slice(0, 5).map((comment) => {
            const text = String(comment.body || '');
            const preview = text.length > 400 ? `${text.slice(0, 400)}…` : text;
            return (
              <div key={comment.id} class="detail-comment">
                <div class="detail-comment-meta">
                  {comment.author} · {relativeTime(comment.createdAt, now)}
                </div>
                <div class="detail-comment-body">{preview}</div>
              </div>
            );
          })
        ) : (
          <p class="muted small">No comments yet.</p>
        )}
      </section>
    </>
  );
}