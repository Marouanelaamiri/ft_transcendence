import "./StatsCard.css";

type StatsCardProps = {
    title: string;
    value: number;
    description?: string;
}

export default function StatsCard({ title, value, description }: StatsCardProps) {
    return (
        <div className="stats-card">
            <div className="stats-card-header">
                <span>{title}</span>
                <span className="stats-card-icon">📁</span>
            </div>
            <h2 className="stats-card-value">{value}</h2>

            {description && (
                <p className="stats-card-description">{description}</p>
            )}
        </div>
    );
}