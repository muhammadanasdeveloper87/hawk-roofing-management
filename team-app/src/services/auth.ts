/**
 * DEMO login. Abhi koi backend connected nahi hai.
 * Apni API yahan lagayein; fail hone par Error throw karein, screen message dikha degi.
 */
export async function signIn(_email: string, _password: string): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 1200));
}
