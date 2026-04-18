const { createClient } = require('./node_modules/@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) env[key.trim()] = value.trim();
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function verify() {
    const { data, error } = await supabase.from('pacientes').select('id, nombre, edad, rango_edad').limit(5);
    if (error) {
        console.error('Error:', error);
        return;
    }
    console.log('Muestra de pacientes:');
    data.forEach(p => {
        console.log(`Nombre: ${p.nombre}, Edad: ${p.edad}, Rango: ${p.rango_edad}`);
    });
}

verify();
