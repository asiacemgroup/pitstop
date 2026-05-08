import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://zspxzmdgyuvepyrocpsi.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpzcHh6bWRneXV2ZXB5cm9jcHNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NzY1NzU5MywiZXhwIjoyMDkzMjMzNTkzfQ.yjZRp2gS0A_Pj-lE9AKkOD-aFtx8xj8ZI0jpiCw7vVs'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)