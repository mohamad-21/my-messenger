import { isAxiosError } from "axios";
import { cn } from "cn";
export { cn };

export function getApiMessage(err: any) {
  if (isAxiosError(err) && err.response) {
    const message = err.response.data.message;
    return Array.isArray(message) ? message.join(", ") : (message as string);
  }
  return "An unexpected error occurred. try again later";
}

export function joinFullName(firstname: string, lastname: string | null) {
  return lastname ? `${firstname} ${lastname}` : firstname;
}

export function messageEvent<T = any>(event: MessageEvent) {
  return JSON.parse(event.data) as { event: string; data: T };
}
