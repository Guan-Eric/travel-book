import { Text, View } from "react-native";
import { formatCommentTimestamp } from "@/lib/datetime";
import type { Comment } from "@/types/models";

type Props = {
  comments: Comment[];
  emptyLabel?: string;
};

export function CommentList({
  comments,
  emptyLabel = "No comments yet — start the thread.",
}: Props) {
  if (comments.length === 0) {
    return (
      <Text className="mb-3 font-sans text-base text-muted">{emptyLabel}</Text>
    );
  }

  return (
    <>
      {comments.map((comment) => (
        <View
          key={comment.id}
          className="mb-3 rounded-card border border-line bg-card px-4 py-3"
        >
          <View className="flex-row items-baseline justify-between gap-3">
            <Text className="flex-1 font-sans-medium text-sm text-ink">
              {comment.authorName}
            </Text>
            <Text className="font-sans text-xs text-muted">
              {formatCommentTimestamp(comment.createdAt)}
            </Text>
          </View>
          <Text className="mt-1 font-sans text-base leading-6 text-ink">
            {comment.body}
          </Text>
        </View>
      ))}
    </>
  );
}
