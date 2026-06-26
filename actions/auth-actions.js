"use server";

import { createAuthSession, destroySession } from "@/lib/auth";
import { hashUserPassword, verifyPassword } from "@/lib/hash";
import { createUser, getUserByEmail } from "@/lib/user";
import { redirect } from "next/navigation";

export async function signup(prevState, formData) {
  const email = formData.get("email");
  const password = formData.get("password");
  //validate user
  let errors = {};
  if (!email.includes("@"))
    errors.email = "please enter a valid email address.";

  if (password.trim().length < 8)
    errors.password = "password must be at least 8 characters.";

  if (Object.keys(errors).length > 0)
    return {
      errors,
    };
  //create user
  const hashedPassword = hashUserPassword(password);
  try {
    const id = createUser(email, hashedPassword);
    await createAuthSession(id);
    redirect("/training");
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return {
        errors: {
          email: "email already exists!",
        },
      };
    }
    // If an unexpected error occurred in createUser, re-throw it so it can be handled upstream.
    throw error;
  }
}
export async function login(prevState, formData) {
  const email = formData.get("email");
  const password = formData.get("password");

  const existingUser = getUserByEmail(email);
  if (!existingUser) {
    return {
      errors: {
        email: "email Not Found!",
      },
    };
  }
  const isValidPassword = verifyPassword(existingUser.password, password);

  if (!isValidPassword) {
    return {
      errors: {
        email: "incorrect password!",
      },
    };
  }
  try {
    await createAuthSession(existingUser.id);
    redirect("/training");
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return {
        errors: {
          email: "email already exists!",
        },
      };
    }
    // If an unexpected error occurred in createUser, re-throw it so it can be handled upstream.
    throw error;
  }
}

export async function auth(mode, prevState, formData) {
  if (mode == "login") {
    return login(prevState, formData);
  }
  return signup(prevState, formData);
}

export async function logout() {
  await destroySession();
  redirect("/");
}
