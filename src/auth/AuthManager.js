import { supabase, isSupabaseConfigured } from './supabaseClient.js';

/**
 * Complete Email Authentication, Cloud Profile & Match Stats Manager
 * Supports:
 *  - Email + Password Sign In & Sign Up (with confirmation email resend)
 *  - Email 6-digit OTP / Magic Link Login
 *  - Forgot Password & In-App Password Recovery Update
 *  - Cloud Profile (nickname, wins, losses) & Recent Match History sync via Supabase RLS
 */

function translateAuthError(err) {
  const msg = String(err?.message || err || '操作失败');
  const low = msg.toLowerCase();
  if (low.includes('invalid login credentials')) return '邮箱或密码错误，请检查后重试';
  if (low.includes('email not confirmed')) return '该邮箱尚未验证，请先前往邮箱点击验证链接（或点击下方重新发送）';
  if (low.includes('user already registered')) return '该邮箱已注册，请直接切换到「密码登录」';
  if (low.includes('password should be at least')) return '密码长度至少需要 6 位字符';
  if (low.includes('unable to validate email') || low.includes('invalid email')) return '请输入正确的邮箱格式';
  if (low.includes('rate limit') || low.includes('too many requests') || low.includes('after')) {
    return '发送频率过快，请稍等 60 秒后再试';
  }
  if (low.includes('token has expired') || low.includes('invalid') && low.includes('otp')) {
    return '验证码无效或已过期，请重新获取';
  }
  if (low.includes('same password')) return '新密码不能与原密码相同';
  return msg;
}

function getRedirectUrl() {
  return `${window.location.origin}${window.location.pathname}`;
}

export class AuthManager {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.user = null;
    this.profile = null;
    this.ready = false;
  }

  get enabled() {
    return isSupabaseConfigured && Boolean(supabase);
  }

  async init() {
    if (!this.enabled) {
      this.ready = true;
      return;
    }

    // Listen to all auth state transitions (including PKCE email callback & password recovery)
    supabase.auth.onAuthStateChange(async (event, session) => {
      this.user = session?.user ?? null;

      if (event === 'PASSWORD_RECOVERY') {
        this.callbacks.onPasswordRecovery?.();
      }

      if (this.user) {
        await this.loadProfile();
      } else {
        this.profile = null;
      }

      this.callbacks.onAuthChange?.({
        event,
        user: this.user,
        profile: this.profile,
      });
    });

    // Hydrate existing session cleanly
    try {
      const { data } = await supabase.auth.getSession();
      this.user = data?.session?.user ?? null;
      if (this.user) {
        await this.loadProfile();
      }
    } catch {
      // Ignore network hiccup on initial boot
    } finally {
      this.ready = true;
      this.callbacks.onAuthChange?.({
        event: 'INITIAL',
        user: this.user,
        profile: this.profile,
      });
    }
  }

  async loadProfile() {
    if (!this.enabled || !this.user) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, nickname, wins, losses, shots_taken, balls_pocketed')
        .eq('id', this.user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        // Ensure profile row exists if user was created before trigger
        const fallbackNick =
          this.user.user_metadata?.nickname ||
          (this.user.email ? this.user.email.split('@')[0] : '台球手');
        const { data: created } = await supabase
          .from('profiles')
          .upsert(
            {
              id: this.user.id,
              email: this.user.email || '',
              nickname: String(fallbackNick).slice(0, 14),
            },
            { onConflict: 'id' }
          )
          .select('id, email, nickname, wins, losses, shots_taken, balls_pocketed')
          .single();
        this.profile = created || null;
      } else {
        this.profile = data;
      }
      return this.profile;
    } catch {
      return this.profile;
    }
  }

  async signUpWithEmail(email, password, nickname) {
    if (!this.enabled) throw new Error('尚未配置 Supabase 认证服务');
    const cleanEmail = email.trim().toLowerCase();
    const cleanNick = (nickname || cleanEmail.split('@')[0] || '台球手').trim().slice(0, 14);

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: getRedirectUrl(),
        data: { nickname: cleanNick },
      },
    });
    if (error) throw new Error(translateAuthError(error));

    // If email confirmations are enabled, session is null until email is verified
    const needsConfirmation = !data.session;
    return { user: data.user, session: data.session, needsConfirmation };
  }

  async signInWithPassword(email, password) {
    if (!this.enabled) throw new Error('尚未配置 Supabase 认证服务');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new Error(translateAuthError(error));
    return data;
  }

  async resendConfirmationEmail(email) {
    if (!this.enabled) throw new Error('尚未配置 Supabase 认证服务');
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: getRedirectUrl() },
    });
    if (error) throw new Error(translateAuthError(error));
  }

  async sendEmailOtp(email) {
    if (!this.enabled) throw new Error('尚未配置 Supabase 认证服务');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: getRedirectUrl(),
      },
    });
    if (error) throw new Error(translateAuthError(error));
  }

  async verifyEmailOtp(email, token) {
    if (!this.enabled) throw new Error('尚未配置 Supabase 认证服务');
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: 'email',
    });
    if (error) throw new Error(translateAuthError(error));
    return data;
  }

  async sendPasswordReset(email) {
    if (!this.enabled) throw new Error('尚未配置 Supabase 认证服务');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: getRedirectUrl(),
    });
    if (error) throw new Error(translateAuthError(error));
  }

  async updatePassword(newPassword) {
    if (!this.enabled) throw new Error('尚未配置 Supabase 认证服务');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(translateAuthError(error));
  }

  async updateNickname(nickname) {
    if (!this.enabled || !this.user) throw new Error('请先登录后再修改昵称');
    const clean = nickname.trim().slice(0, 14);
    if (!clean) throw new Error('昵称不能为空');
    const { data, error } = await supabase
      .from('profiles')
      .update({ nickname: clean })
      .eq('id', this.user.id)
      .select('id, email, nickname, wins, losses, shots_taken, balls_pocketed')
      .single();
    if (error) throw new Error(translateAuthError(error));
    this.profile = data;
    this.callbacks.onAuthChange?.({
      event: 'PROFILE_UPDATED',
      user: this.user,
      profile: this.profile,
    });
    return data;
  }

  async recordMatch({ mode, opponentName, won, reason }) {
    if (!this.enabled || !this.user) return;
    try {
      await supabase.from('matches').insert({
        user_id: this.user.id,
        mode,
        opponent_name: String(opponentName || '对手').slice(0, 24),
        result: won ? 'win' : 'loss',
        reason: String(reason || '').slice(0, 80),
      });

      const curr = this.profile || (await this.loadProfile());
      if (curr) {
        const nextWins = (curr.wins || 0) + (won ? 1 : 0);
        const nextLosses = (curr.losses || 0) + (won ? 0 : 1);
        const { data } = await supabase
          .from('profiles')
          .update({ wins: nextWins, losses: nextLosses })
          .eq('id', this.user.id)
          .select('id, email, nickname, wins, losses, shots_taken, balls_pocketed')
          .single();
        if (data) {
          this.profile = data;
          this.callbacks.onAuthChange?.({
            event: 'PROFILE_UPDATED',
            user: this.user,
            profile: this.profile,
          });
        }
      }
    } catch {
      // Non-blocking stats sync
    }
  }

  async getRecentMatches(limit = 10) {
    if (!this.enabled || !this.user) return [];
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('id, mode, opponent_name, result, reason, created_at')
        .eq('user_id', this.user.id)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  }

  async signOut() {
    if (!this.enabled) return;
    await supabase.auth.signOut();
    this.user = null;
    this.profile = null;
  }
}
