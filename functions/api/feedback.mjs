import { handleMessageRequest } from './_lib/telegram.mjs';

export const onRequestPost = ({ request, env }) => handleMessageRequest({ request, env, kind: 'feedback' });
