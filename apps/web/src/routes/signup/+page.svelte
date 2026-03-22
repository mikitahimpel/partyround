<script lang="ts">
  import { SignupForm } from "$lib/modules/auth";
</script>

<div class="min-h-screen flex items-center justify-center p-4">
  <div class="max-w-md w-full">
    <h1 class="text-3xl font-bold text-white text-center mb-8">Create Account</h1>
    <SignupForm />
    <p class="text-center mt-4 text-white/60">
      Already have an account? <a href="/login" class="underline">Sign in</a>
    </p>
  </div>
</div>
