/** Who is asking. Auth puts it on every request, and handlers pass it to the services. */
export type AuthContext = {
  userId: string;
  name: string;
  email: string;
};
