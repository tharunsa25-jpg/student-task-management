const getJenkinsHeaders = () => {
  const headers = { Accept: 'application/json' };
  if (process.env.JENKINS_USER && process.env.JENKINS_API_TOKEN) {
    const creds = Buffer.from(`${process.env.JENKINS_USER}:${process.env.JENKINS_API_TOKEN}`).toString('base64');
    headers.Authorization = `Basic ${creds}`;
  }
  return headers;
};

/**
 * Fetches real build history, pipeline stage statuses, and metrics from Jenkins REST API.
 * Never fabricates build numbers or stages.
 */
const getJenkinsStatus = async () => {
  const jenkinsUrl = (process.env.JENKINS_URL || '').trim();
  const jobName = (process.env.JENKINS_JOB_NAME || 'student-task-devops').trim();

  if (!jenkinsUrl) {
    return {
      connected: false,
      status: 'DISCONNECTED',
      url: null,
      jobName,
      message: 'JENKINS_URL is not configured in environment variables',
      latestBuild: null,
      lastSuccessfulBuild: null,
      builds: [],
      stages: [],
      summary: { total: 0, successful: 0, failed: 0, running: 0, avgDurationSec: 0, successRate: 0 },
    };
  }

  const baseUrl = jenkinsUrl.replace(/\/$/, '');
  const apiUrl = `${baseUrl}/job/${encodeURIComponent(jobName)}/api/json?tree=name,url,color,lastBuild[number,result,timestamp,duration,building,url],lastSuccessfulBuild[number,timestamp,duration,url],builds[number,result,timestamp,duration,building,url]{0,15}`;
  const headers = getJenkinsHeaders();

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(apiUrl, { headers, signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        connected: false,
        status: 'DISCONNECTED',
        url: baseUrl,
        jobName,
        message: `Jenkins responded with HTTP ${response.status} (${response.statusText})`,
        latestBuild: null,
        lastSuccessfulBuild: null,
        builds: [],
        stages: [],
        summary: { total: 0, successful: 0, failed: 0, running: 0, avgDurationSec: 0, successRate: 0 },
      };
    }

    const data = await response.json();
    const builds = Array.isArray(data.builds) ? data.builds : [];
    const successful = builds.filter((b) => b.result === 'SUCCESS').length;
    const failed = builds.filter((b) => b.result === 'FAILURE').length;
    const running = builds.filter((b) => b.building === true).length;
    const completedBuilds = builds.filter((b) => !b.building && b.duration > 0);
    const avgDurationSec = completedBuilds.length
      ? Math.round(completedBuilds.reduce((acc, b) => acc + b.duration, 0) / completedBuilds.length / 1000)
      : 0;
    const finishedCount = successful + failed;
    const successRate = finishedCount > 0 ? Math.round((successful / finishedCount) * 100) : 0;

    // Fetch pipeline stage details for latest build via Jenkins Pipeline Stage View API
    let stages = [];
    if (data.lastBuild?.number) {
      try {
        const wfRes = await fetch(
          `${baseUrl}/job/${encodeURIComponent(jobName)}/${data.lastBuild.number}/wfapi/describe`,
          { headers, signal: AbortSignal.timeout(2500) }
        );
        if (wfRes.ok) {
          const wfData = await wfRes.json();
          stages = (wfData.stages || []).map((s) => ({
            id: s.id,
            name: s.name,
            status: s.status,
            durationMillis: s.durationMillis,
          }));
        }
      } catch {
        // Stage View plugin optional
      }
    }

    return {
      connected: true,
      status: data.lastBuild?.building ? 'BUILDING' : data.lastBuild?.result || 'CONNECTED',
      url: baseUrl,
      jobName: data.name || jobName,
      message: 'Connected to Jenkins REST API',
      latestBuild: data.lastBuild || null,
      lastSuccessfulBuild: data.lastSuccessfulBuild || null,
      builds,
      stages,
      summary: {
        total: builds.length,
        successful,
        failed,
        running,
        avgDurationSec,
        successRate,
      },
    };
  } catch (error) {
    return {
      connected: false,
      status: 'DISCONNECTED',
      url: baseUrl,
      jobName,
      message: error.name === 'AbortError'
        ? `Connection to Jenkins (${baseUrl}) timed out`
        : `Jenkins unreachable at ${baseUrl}: ${error.message}`,
      latestBuild: null,
      lastSuccessfulBuild: null,
      builds: [],
      stages: [],
      summary: { total: 0, successful: 0, failed: 0, running: 0, avgDurationSec: 0, successRate: 0 },
    };
  }
};

module.exports = { getJenkinsStatus };
