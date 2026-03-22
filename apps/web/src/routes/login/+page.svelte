<script lang="ts">
  import { LoginForm } from "$lib/modules/auth";
</script>

<div class="min-h-screen flex items-center justify-center p-4">
  <div class="max-w-md w-full">
    <h1 class="text-3xl font-bold text-white text-center mb-8">Sign In</h1>
    <LoginForm />
    <p class="text-center mt-4 text-white/60">
      Don't have an account? <a href="/signup" class="underline">Sign up</a>
    </p>
  </div>
</div>
