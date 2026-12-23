import bcrypt from "bcrypt";

interface HashProps {
  plainText: string;
  saltRounds?: number;
}
interface CompareHashProps {
  plainText: string;
  hash: string;
}
export const generateHash = async ({
  plainText,
  saltRounds = parseInt(process.env.SALT_ROUNDS as string) || 10,
}: HashProps): Promise<string> => {
  return await bcrypt.hash(plainText, saltRounds || 10);
};

export const compareHash = async ({ plainText, hash }: CompareHashProps) => {
  return await bcrypt.compare(plainText, hash);
};
