import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  Play, 
  Pause,
  GitBranch,
  User,
  Calendar,
  ExternalLink
} from 'lucide-react';

const JobCard = ({ job, onViewLogs, onCancel, onTrigger, onRerun, onDelete }) => {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'queued':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'running':
        return <Play className="w-5 h-5 text-blue-500 animate-pulse" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'cancelled':
        return <Pause className="w-5 h-5 text-gray-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'queued':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'running':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'success':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDuration = (startTime, endTime) => {
    if (!startTime || !endTime) return 'N/A';
    const start = new Date(startTime);
    const end = new Date(endTime);
    const duration = Math.round((end - start) / 1000);
    
    if (duration < 60) return `${duration}s`;
    if (duration < 3600) return `${Math.round(duration / 60)}m`;
    return `${Math.round(duration / 3600)}h`;
  };

  const getQueueTime = () => {
    if (!job.created_at || !job.started_at) return 'N/A';
    const created = new Date(job.created_at);
    const started = new Date(job.started_at);
    const queueTime = Math.round((started - created) / 1000);
    
    if (queueTime < 1) return '<1s';
    if (queueTime < 60) return `${queueTime}s`;
    if (queueTime < 3600) return `${Math.round(queueTime / 60)}m`;
    return `${Math.round(queueTime / 3600)}h`;
  };

  return (
    <div className="job-card bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-all duration-200">
      <div className="job-card-content">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3 min-w-0 flex-1">
            {getStatusIcon(job.status)}
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-semibold text-gray-900 truncate">
                {job.repository_url.split('/').pop()?.replace('.git', '') || 'Unknown Repository'}
              </h3>
              <p className="text-sm text-gray-600 truncate">
                {job.repository_url}
              </p>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap ml-3 ${getStatusColor(job.status)}`}>
            {job.status.toUpperCase()}
          </span>
        </div>

        {/* Job Details */}
        <div className="job-details-grid mb-4 text-sm">
        <div className="flex items-center space-x-2 text-gray-600">
          <GitBranch className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">
            <span className="text-gray-500">Branch:</span> 
            <span className="font-medium ml-1">{job.branch}</span>
          </span>
        </div>
        
        {/* Timing Information */}
        <div className="flex items-center space-x-2 text-gray-600">
          <Clock className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">
            <span className="text-gray-500">Queue Time:</span> 
            <span className="font-medium ml-1">{getQueueTime()}</span>
          </span>
        </div>
        
        {job.author && (
          <div className="flex items-center space-x-2 text-gray-600">
            <User className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">
              <span className="text-gray-500">Author:</span> 
              <span className="font-medium ml-1">{job.author}</span>
            </span>
          </div>
        )}
        
        <div className="flex items-center space-x-2 text-gray-600">
          <Calendar className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">
            <span className="text-gray-500">Created:</span> 
            <span className="ml-1">{formatDistanceToNow(new Date(job.created_at), { addSuffix: true })}</span>
          </span>
        </div>
        
        <div className="flex items-center space-x-2 text-gray-600">
          <Clock className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">
            <span className="text-gray-500">Duration:</span> 
            <span className="font-medium ml-1">{formatDuration(job.started_at, job.completed_at)}</span>
          </span>
        </div>
      </div>

      {/* Commit Information */}
      <div className="flex-grow mb-4">
        <div className="bg-gray-50 p-3 rounded border-l-4 border-blue-400 min-h-[80px] flex flex-col justify-center">
          {job.commit_message ? (
            <p className="text-sm text-gray-700 mb-2">
              <span className="font-medium">Message:</span> {job.commit_message}
            </p>
          ) : (
            <p className="text-sm text-gray-500 mb-2">
              <span className="font-medium">Message:</span> No commit message
            </p>
          )}
          {job.commit_hash ? (
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span className="font-medium">Hash:</span>
              <code className="bg-white px-2 py-1 rounded text-xs font-mono border">
                {job.commit_hash.substring(0, 8)}
              </code>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <span className="font-medium">Hash:</span>
              <span className="text-xs">Not available</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="job-card-actions flex items-center justify-between pt-4 border-t border-gray-200">
        <button
          onClick={() => onViewLogs(job)}
          className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
        >
          <ExternalLink className="w-4 h-4" />
          <span>View Logs</span>
        </button>
        
        <div className="flex space-x-2">
          {(job.status === 'queued' || job.status === 'running') && (
            <button
              onClick={() => onCancel(job.id)}
              className="px-3 py-1 text-xs font-medium text-red-600 hover:text-red-800 border border-red-300 rounded hover:bg-red-50"
            >
              Cancel
            </button>
          )}
          
          {/* Trigger Button - Shows for stuck QUEUED jobs */}
          {(job.status === 'queued') && (
            <button
              onClick={() => {
                if (window.confirm(`Trigger stuck job: ${job.repository_url.split('/').pop()?.replace('.git', '')}?`)) {
                  onTrigger(job.id);
                }
              }}
              className="px-3 py-1 text-xs font-medium text-blue-600 hover:text-blue-800 border border-blue-300 rounded hover:bg-blue-50"
              title="Trigger stuck job"
            >
              ⚡ Trigger
            </button>
          )}

          {/* Test Cancel Button - Shows for all non-cancelled jobs */}
          {(job.status !== 'cancelled') && (
            <button
              onClick={() => {
                if (window.confirm(`Cancel job: ${job.repository_url.split('/').pop()?.replace('.git', '')}?`)) {
                  onCancel(job.id);
                }
              }}
              className="px-3 py-1 text-xs font-medium text-orange-600 hover:text-orange-800 border border-orange-300 rounded hover:bg-orange-50"
              title="Force cancel this job"
            >
              Force Cancel
            </button>
          )}
          
          {/* Rerun Button - Shows for cancelled and failed jobs */}
          {(job.status === 'cancelled' || job.status === 'failed') && (
            <button
              onClick={() => {
                if (window.confirm(`Rerun job: ${job.repository_url.split('/').pop()?.replace('.git', '')}?`)) {
                  onRerun(job.id);
                }
              }}
              className="px-3 py-1 text-xs font-medium text-green-600 hover:text-green-800 border border-green-300 rounded hover:bg-green-50"
              title="Rerun this job"
            >
              🔄 Rerun
            </button>
          )}
          
          {(job.status === 'success' || job.status === 'failed' || job.status === 'cancelled') && (
            <button
              onClick={() => {
                console.log('Delete button clicked for job:', job.id, 'Status:', job.status);
                onDelete(job.id);
              }}
              className="px-3 py-1 text-xs font-medium text-red-600 hover:text-red-800 border border-red-300 rounded hover:bg-red-50"
            >
              Delete
            </button>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default JobCard;
