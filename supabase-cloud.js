// SchoolTrack cloud adapter using Supabase Auth + Postgres.
window.STCloudReady = (async () => {
  const { supabaseConfig } = await import('./supabase-config.js');
  if (!supabaseConfig.url || supabaseConfig.url.includes('PASTE_') || !supabaseConfig.anonKey || supabaseConfig.anonKey.includes('PASTE_')) {
    throw new Error('Add your Supabase Project URL and publishable/anon key in supabase-config.js.');
  }
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const client = createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const api = {
    client, session: null, role: 'guest',
    async init() {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      const user = data.session?.user || null;
      if (user) await this._setUser(user);
      else { this.session = null; this.role = 'guest'; }
      return this.session;
    },
    async _setUser(user) {
      this.session = user;
      const { data, error } = await client.from('admins').select('role').eq('user_id', user.id).maybeSingle();
      if (error) throw error;
      this.role = data?.role === 'admin' ? 'admin' : 'guest';
    },
    async guest() {
      let { data: { session } } = await client.auth.getSession();
      if (!session) {
        const result = await client.auth.signInAnonymously();
        if (result.error) throw result.error;
        session = result.data.session;
      }
      await this._setUser(session.user);
      if (this.role === 'admin') this.role = 'guest';
    },
    async admin(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await this._setUser(data.user);
      if (this.role !== 'admin') {
        await client.auth.signOut(); this.session = null; this.role = 'guest';
        throw new Error('This account is not registered as an Admin. Add its Auth user ID to the public.admins table with role = admin.');
      }
    },
    async signout() {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      this.session = null; this.role = 'guest';
    },
    async loadAll() {
      if (!this.session) return { items: [], reports: [], logs: [] };
      const [inv, state] = await Promise.all([
        client.from('inventory').select('item_id,data'),
        client.from('shared_state').select('reports,logs').eq('id', 'main').maybeSingle()
      ]);
      if (inv.error) throw inv.error;
      if (state.error) throw state.error;
      const s = state.data || {};
      return { items: (inv.data || []).map(row => row.data), reports: Array.isArray(s.reports) ? s.reports : [], logs: Array.isArray(s.logs) ? s.logs : [] };
    },
    async sync(items, reports, logs) {
      if (this.role !== 'admin') throw new Error('Only Admin can change shared inventory.');
      const rows = (items || []).map(item => ({ item_id: String(item.id), data: item }));
      if (rows.length) {
        const { error } = await client.from('inventory').upsert(rows, { onConflict: 'item_id' });
        if (error) throw error;
      }
      const wanted = new Set(rows.map(row => row.item_id));
      const { data: existing, error: listError } = await client.from('inventory').select('item_id');
      if (listError) throw listError;
      const stale = (existing || []).map(row => row.item_id).filter(id => !wanted.has(id));
      if (stale.length) {
        const { error } = await client.from('inventory').delete().in('item_id', stale);
        if (error) throw error;
      }
      const { error: stateError } = await client.from('shared_state').upsert({ id: 'main', reports: (reports || []).slice(0, 300), logs: (logs || []).slice(0, 100), updated_at: new Date().toISOString() });
      if (stateError) throw stateError;
    },
    async submitRequest(data) {
      if (!this.session) throw new Error('Please enter as Guest first.');
      const { error } = await client.from('requests').insert({ item_name: data.item, quantity: data.quantity, purpose: data.purpose, requester_name: data.requester, status: 'Pending', uid: this.session.id });
      if (error) throw error;
    },
    async refreshRequests() {
      if (!this.session) return [];
      let q = client.from('requests').select('*').order('created_at', { ascending: false }).limit(100);
      if (this.role !== 'admin') q = q.eq('uid', this.session.id);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []).map(row => ({ ...row, created_at: row.created_at || new Date().toISOString() }));
    },
    async updateRequest(id, status) {
      if (this.role !== 'admin') throw new Error('Only Admin can update requests.');
      const { error } = await client.from('requests').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    }
  };
  window.STCloud = api;
  return api;
})();
