type Attachment = {
  userId?: string;
};

export function createUserIdAttachment(
  attachment: Attachment | null,
  userId: string,
) {
  if (attachment === null) {
    return { userId };
  }

  return { ...attachment, userId };
}

export function extractUserIdFromAttachment(attachment: Attachment | null) {
  if (attachment === null || !attachment.userId) {
    throw new Error("Attachment is null");
  }

  return attachment.userId;
}
