import {
  experimental_encodeHibernationRPCEvent as encodeHibernationRPCEvent,
  experimental_HibernationEventIterator as HibernationEventIterator,
} from "@orpc/server/hibernation";

type Subscription<TEndpoint> = {
  id: number;
  endpoint: TEndpoint;
};

type Attachment<TEndpoint> = {
  subscriptions?: Subscription<TEndpoint>[];
};

function createSubscribedAttachment<TEndpoint>(
  attachment: Attachment<TEndpoint> | null,
  { id, endpoint }: Subscription<TEndpoint>,
): Attachment<TEndpoint> {
  if (attachment === null) {
    return { subscriptions: [{ id, endpoint }] };
  }

  return {
    ...attachment,
    subscriptions: [...(attachment.subscriptions || []), { id, endpoint }],
  };
}

function getSubscriptions<TEndpoint>(
  attachment: Attachment<TEndpoint> | null,
): Subscription<TEndpoint>[] {
  if (attachment === null) {
    return [];
  }

  return attachment.subscriptions || [];
}

export type ReactiveEndpointsHandler<
  TEndpointDefinition extends Record<string, unknown>,
> = {
  define<TEndpoint extends keyof TEndpointDefinition>(
    endpoint: TEndpoint,
  ): HibernationEventIterator<TEndpointDefinition[TEndpoint]>;
  publish(
    endpoint: keyof TEndpointDefinition,
    message: TEndpointDefinition[keyof TEndpointDefinition],
  ): void;
};

export function createReactiveEndpointsHandler<
  TEndpointDefinition extends Record<string, unknown>,
>(
  ws: WebSocket,
  getWebsockets: () => WebSocket[],
): ReactiveEndpointsHandler<TEndpointDefinition> {
  return {
    define<TEndpoint extends keyof TEndpointDefinition>(endpoint: TEndpoint) {
      return new HibernationEventIterator<TEndpointDefinition[TEndpoint]>(
        (id) => {
          const attachment = ws.deserializeAttachment();
          ws.serializeAttachment(
            createSubscribedAttachment(attachment, { id, endpoint }),
          );
        },
      );
    },
    publish(
      endpoint: keyof TEndpointDefinition,
      message: TEndpointDefinition[keyof TEndpointDefinition],
    ) {
      getWebsockets().forEach((ws) => {
        const subscirption = getSubscriptions<keyof TEndpointDefinition>(
          ws.deserializeAttachment(),
        ).find((attachment) => attachment.endpoint === endpoint);
        if (!subscirption) {
          return;
        }
        ws.send(encodeHibernationRPCEvent(subscirption.id, message));
      });
    },
  };
}
