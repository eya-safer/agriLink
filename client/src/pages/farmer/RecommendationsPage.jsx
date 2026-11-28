import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { api } from "../../services/api";
import StatusBadge from "../../components/common/StatusBadge";

function getErrorMessage(error) {
  return error.response?.data?.error?.message || "Unable to load recommendations.";
}

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/farmer/recommendations")
      .then(({ data }) => { if (active) setRecommendations(data.data); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="feature-page">
      <div className="page-title-row">
        <div>
          <div className="section-kicker">FARMER WORKSPACE</div>
          <h1>Recommendations</h1>
          <p>Advice published for you by agricultural experts.</p>
        </div>
      </div>
      {error && <div className="auth-form-error" role="alert">{error}</div>}
      {loading ? (
        <div className="empty-state">Loading recommendations...</div>
      ) : error ? null : recommendations.length ? (
        <div className="recommendation-list">
          {recommendations.map((recommendation) => {
            const expertName = [
              recommendation.expertId?.firstName,
              recommendation.expertId?.lastName
            ].filter(Boolean).join(" ") || "Agricultural expert";
            return (
              <article className="recommendation-card content-card farmer-recommendation-card" key={recommendation._id}>
                <div className="recommendation-index"><BookOpen size={16} /></div>
                <div className="recommendation-copy">
                  <span>From {expertName} · {new Date(recommendation.createdAt).toLocaleDateString()}</span>
                  <h3>{recommendation.title}</h3>
                  <p>{recommendation.content}</p>
                  {recommendation.cropId?.name && <p>Crop: {recommendation.cropId.name}</p>}
                  {recommendation.problemId?.title && <p>Related problem: {recommendation.problemId.title}</p>}
                  {recommendation.steps?.length > 0 && (
                    <div className="recommendation-details">
                      <b>Recommended steps</b>
                      <ol>{recommendation.steps.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}</ol>
                    </div>
                  )}
                  {recommendation.warnings?.length > 0 && (
                    <div className="recommendation-details">
                      <b>Warnings</b>
                      <ul>{recommendation.warnings.map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}</ul>
                    </div>
                  )}
                </div>
                <StatusBadge>Published</StatusBadge>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <BookOpen size={24} />
          <b>No recommendations yet</b>
          <span>Recommendations published for you by any expert will appear here.</span>
        </div>
      )}
    </div>
  );
}
