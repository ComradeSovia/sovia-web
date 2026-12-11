import type { PublicPlan } from "./model";

export const planRequestSourceSelect = {
  where: { request: { status: "ACCEPTED" as const } },
  select: {
    request: {
      select: {
        channel: true,
        commentSources: {
          select: {
            review: {
              select: {
                comment: { select: { id: true, videoId: true } },
              },
            },
          },
        },
      },
    },
  },
};

type RequestSource = {
  request: {
    channel: string;
    commentSources: { review: { comment: { id: string; videoId: string } } }[];
  };
};

export function youtubeCommentSources(requests: RequestSource[]) {
  const comments = new Map<string, string>();
  for (const { request } of requests) {
    for (const {
      review: { comment },
    } of request.commentSources) {
      const url = new URL("https://www.youtube.com/watch");
      url.searchParams.set("v", comment.videoId);
      url.searchParams.set("lc", comment.id);
      comments.set(comment.id, url.href);
    }
  }
  return comments;
}

export function publicRequestSource(
  requests: RequestSource[],
  comments: Map<string, string>,
  selectedCommentId: string | null,
): PublicPlan["requestSource"] {
  return {
    youtube:
      comments.size > 0 ||
      requests.some(({ request }) => request.channel === "YOUTUBE_COMMENT"),
    website: requests.some(({ request }) =>
      ["WEBSITE", "LEGACY_CONTACT"].includes(request.channel),
    ),
    imported: requests.some(({ request }) => request.channel === "CHAT_IMPORT"),
    youtubeCommentUrl: selectedCommentId
      ? (comments.get(selectedCommentId) ?? null)
      : null,
  };
}
