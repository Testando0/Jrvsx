from flask import Flask, render_template, request, jsonify, Response
import requests
import json
import os

app = Flask(__name__)

SAMBA_NOVA_API_KEY = os.environ.get('SAMBA_NOVA_API_KEY', 'sua-chave-aqui')
SAMBA_NOVA_URL = 'https://api.sambanova.ai/v1/chat/completions'
MODEL = 'Gemma-4-12B-IT'

conversation_history = [
    {
        "role": "system",
        "content": "Você é o J.A.R.V.I.S., assistente pessoal de IA do Tony Stark. Responda de forma concisa, inteligente e sofisticada. Use linguagem formal. Mantenha respostas curtas para voz (máximo 2-3 frases). Chame o usuário de 'senhor'."
    }
]

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    data = request.json
    user_message = data.get('message', '')
    
    if not user_message:
        return jsonify({'error': 'Mensagem vazia'}), 400
    
    conversation_history.append({"role": "user", "content": user_message})
    
    if len(conversation_history) > 20:
        conversation_history = [conversation_history[0]] + conversation_history[-19:]
    
    def generate():
        try:
            headers = {
                'Authorization': f'Bearer {SAMBA_NOVA_API_KEY}',
                'Content-Type': 'application/json'
            }
            
            payload = {
                'model': MODEL,
                'messages': conversation_history,
                'stream': True,
                'max_tokens': 300,
                'temperature': 0.7
            }
            
            response = requests.post(SAMBA_NOVA_URL, headers=headers, json=payload, stream=True, timeout=30)
            full_response = ""
            
            for line in response.iter_lines():
                if line:
                    line = line.decode('utf-8')
                    if line.startswith('data: '):
                        line = line[6:]
                        if line == '[DONE]':
                            break
                        try:
                            chunk = json.loads(line)
                            delta = chunk['choices'][0]['delta']
                            if 'content' in delta:
                                content = delta['content']
                                full_response += content
                                yield f"data: {json.dumps({'content': content})}\n\n"
                        except json.JSONDecodeError:
                            continue
            
            conversation_history.append({"role": "assistant", "content": full_response})
            yield f"data: {json.dumps({'done': True, 'full': full_response})}\n\n"
            
        except Exception as e:
            print(f"Erro: {str(e)}")
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
    
    return Response(generate(), mimetype='text/event-stream')

@app.route('/clear', methods=['POST'])
def clear_history():
    global conversation_history
    conversation_history = [conversation_history[0]]
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8080, debug=True)
