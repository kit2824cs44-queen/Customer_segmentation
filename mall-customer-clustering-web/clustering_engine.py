import pandas as pd
import numpy as np
from sklearn.cluster import KMeans
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

def run_clustering(file_stream_or_path, algorithm='kmeans', n_clusters=5):
    if isinstance(file_stream_or_path, str):
        df = pd.read_csv(file_stream_or_path)
    else:
        df = pd.read_csv(file_stream_or_path)

    # We expect these columns: 'Annual Income (k$)', 'Spending Score (1-100)'
    # Fallback to general two columns if specific names are not matched
    cols = df.columns
    income_col = 'Annual Income (k$)' if 'Annual Income (k$)' in cols else cols[1] if len(cols) > 2 else cols[0]
    spend_col = 'Spending Score (1-100)' if 'Spending Score (1-100)' in cols else cols[2] if len(cols) > 2 else cols[1]

    X = df[[income_col, spend_col]].copy()
    
    # Scale data
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    if algorithm.lower() == 'gmm':
        model = GaussianMixture(n_components=n_clusters, random_state=42)
        clusters = model.fit_predict(X_scaled)
    else:
        model = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        clusters = model.fit_predict(X_scaled)

    df['Cluster'] = clusters
    
    # Calculate silhouette score
    sil_score = 0.0
    if n_clusters > 1 and len(df) > n_clusters:
        sil_score = silhouette_score(X_scaled, clusters)

    points = []
    for idx, row in df.iterrows():
        points.append({
            'x': row[income_col],
            'y': row[spend_col],
            'cluster': int(row['Cluster']),
            'id': int(row.get('CustomerID', idx)),
            'age': int(row.get('Age', 0)) if 'Age' in cols else 0,
            'gender': row.get('Gender', 'Unknown') if 'Gender' in cols else 'Unknown'
        })

    personas = []
    
    for c in range(n_clusters):
        c_df = df[df['Cluster'] == c]
        if len(c_df) == 0:
            continue
        inc_mean = c_df[income_col].mean()
        score_mean = c_df[spend_col].mean()
        age_mean = c_df['Age'].mean() if 'Age' in cols else 0
        
        desc = "Average Shopper"
        if inc_mean > 60 and score_mean > 60:
            desc = "Premium Target (High Income, High Spend)"
        elif inc_mean > 60 and score_mean <= 60:
            desc = "Conservative (High Income, Low Spend)"
        elif inc_mean <= 60 and score_mean > 60:
            desc = "Careless (Low Income, High Spend)"
        elif inc_mean <= 60 and score_mean <= 60:
            desc = "Sensible (Low Income, Low Spend)"
            
        personas.append({
            'cluster': c,
            'count': len(c_df),
            'avg_age': int(round(age_mean)),
            'avg_income': round(float(inc_mean), 2),
            'avg_score': round(float(score_mean), 2),
            'description': desc
        })

    return {
        'silhouette_score': round(float(sil_score), 4),
        'points': points,
        'personas': personas,
        'total_customers': len(df)
    }
