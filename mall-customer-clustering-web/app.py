import os
from flask import Flask, request, jsonify, send_from_directory
from clustering_engine import run_clustering
from werkzeug.utils import secure_filename

app = Flask(__name__, static_folder='static')
app.config['UPLOAD_FOLDER'] = 'uploads'
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

DEFAULT_DATASET = 'Mall_Customers.csv'

@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/api/cluster', methods=['POST'])
def cluster_api():
    algorithm = request.form.get('algorithm', 'kmeans')
    n_clusters = int(request.form.get('n_clusters', 5))
    
    if 'file' not in request.files or request.files['file'].filename == '':
        return jsonify({'error': 'Please upload a dataset.'}), 400
        
    file = request.files['file']
    filename = secure_filename(file.filename)
    upload_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(upload_path)
    file_path = upload_path
        
    try:
        if not os.path.exists(file_path):
            return jsonify({'error': 'Dataset not found.'}), 400
            
        results = run_clustering(file_path, algorithm=algorithm, n_clusters=n_clusters)
        return jsonify(results)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000, host='0.0.0.0')
