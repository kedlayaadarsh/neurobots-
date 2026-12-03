import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Background,
  Controls,
  Edge,
  MarkerType,
  Node,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowRight, Award, Briefcase, Cpu, FileCheck, GitBranch, MessageSquareCode } from 'lucide-react';
import { useSkillSight } from '../context/SkillSightContext';
import { ScoreBadge } from '../components/common/ScoreBadge';

interface GraphEntityMeta {
  id: string;
  label: string;
  kind: 'Skill' | 'Evidence' | 'Career';
  proficiency?: number;
  summary: string;
  evidenceItems: string[];
  relatedProjects: string[];
  relatedCareers: string[];
  connectedNames: string[];
}

export const SkillGraphPage: React.FC = () => {
  const { profile, careerEvaluations, resumeAnalysis, activeReport } = useSkillSight();
  const [filterKind, setFilterKind] = useState<'All' | 'Skill' | 'Evidence' | 'Career'>('All');
  const [selectedId, setSelectedId] = useState<string>('skill-python');

  const { nodes, edges, metadataMap } = useMemo(() => {
    const meta: Record<string, GraphEntityMeta> = {};
    const builtNodes: Node[] = [];
    const builtEdges: Edge[] = [];

    const topSkills = profile.skills.slice(0, 6);
    const topCareers = careerEvaluations.slice(0, 3);

    topSkills.forEach((sk, idx) => {
      const nodeId = `skill-${sk.name.toLowerCase().replace(/\W+/g, '-')}`;
      const relatedProjs = profile.projects
        .filter((p) => p.skillsUsed.some((u) => u.toLowerCase() === sk.name.toLowerCase()))
        .map((p) => p.title);
      const relatedCrs = topCareers
        .filter(
          (c) =>
            c.career.requiredTechnicalSkills.some(
              (r) => r.name.toLowerCase() === sk.name.toLowerCase()
            ) ||
            c.career.requiredSoftSkills.some((r) => r.name.toLowerCase() === sk.name.toLowerCase())
        )
        .map((c) => c.career.title);

      meta[nodeId] = {
        id: nodeId,
        label: sk.name,
        kind: 'Skill',
        proficiency: sk.proficiency,
        summary: `${sk.category === 'technical' ? 'Technical' : 'Soft'} skill verified across ${sk.verifiedBy.join(', ')}.`,
        evidenceItems: [
          ...sk.verifiedBy.map((v) => `Verified via ${v}`),
          `Last updated: ${sk.lastUpdated}`,
        ],
        relatedProjects: relatedProjs,
        relatedCareers: relatedCrs.length ? relatedCrs : [topCareers[0].career.title],
        connectedNames: [...relatedProjs, ...relatedCrs],
      };

      builtNodes.push({
        id: nodeId,
        position: { x: 40, y: 40 + idx * 88 },
        data: {
          label: (
            <div className="text-left">
              <div className="text-[10px] font-mono uppercase text-[#0284C7]">Skill</div>
              <div className="text-xs font-semibold text-slate-900">{sk.name}</div>
              <div className="text-[10px] text-slate-500 font-mono">{sk.proficiency}%</div>
            </div>
          ),
        },
        style: {
          background: '#FFFFFF',
          border: '1.5px solid #38BDF8',
          borderRadius: 14,
          padding: '8px 12px',
          width: 175,
          boxShadow: '0 4px 12px rgba(2, 132, 199, 0.08)',
        },
      });
    });

    const evidenceNodes = [
      ...profile.projects.map((p) => ({
        id: `ev-${p.id}`,
        title: p.title,
        tag: 'Project',
        color: '#0369A1',
        summary: p.description,
        skills: p.skillsUsed,
      })),
      {
        id: 'ev-resume',
        title: resumeAnalysis.fileName,
        tag: 'Resume',
        color: '#0284C7',
        summary: `Parsed ${resumeAnalysis.extractedTechnicalSkills.length} technical skills (${resumeAnalysis.compatibilityScore}% illustrative score).`,
        skills: resumeAnalysis.extractedTechnicalSkills.slice(0, 4),
      },
      {
        id: 'ev-interview',
        title: `Mock Interview (${activeReport.overallScore}%)`,
        tag: 'Interview',
        color: '#16A34A',
        summary: `${activeReport.careerTitle} round — Clarity ${activeReport.communicationClarityScore}%.`,
        skills: ['Communication', 'Machine Learning', 'Python'],
      },
      ...(profile.certifications[0]
        ? [
            {
              id: `ev-${profile.certifications[0].id}`,
              title: profile.certifications[0].title,
              tag: 'Certification',
              color: '#D97706',
              summary: `Issued by ${profile.certifications[0].issuer} (${profile.certifications[0].year}).`,
              skills: profile.certifications[0].skills,
            },
          ]
        : []),
    ];

    evidenceNodes.forEach((ev, idx) => {
      meta[ev.id] = {
        id: ev.id,
        label: ev.title,
        kind: 'Evidence',
        summary: ev.summary,
        evidenceItems: [`Artifact type: ${ev.tag}`, `Substantiates: ${ev.skills.join(', ')}`],
        relatedProjects: ev.tag === 'Project' ? [ev.title] : [],
        relatedCareers: topCareers.map((c) => c.career.title),
        connectedNames: ev.skills,
      };

      builtNodes.push({
        id: ev.id,
        position: { x: 320, y: 55 + idx * 102 },
        data: {
          label: (
            <div className="text-left">
              <div className="text-[10px] font-mono uppercase" style={{ color: ev.color }}>
                {ev.tag}
              </div>
              <div className="text-xs font-semibold text-slate-900 truncate">{ev.title}</div>
            </div>
          ),
        },
        style: {
          background: '#F0F9FF',
          border: `1.5px solid ${ev.color}80`,
          borderRadius: 14,
          padding: '8px 12px',
          width: 210,
          boxShadow: '0 4px 12px rgba(2, 132, 199, 0.08)',
        },
      });

      ev.skills.forEach((skName) => {
        const skNodeId = `skill-${skName.toLowerCase().replace(/\W+/g, '-')}`;
        if (meta[skNodeId]) {
          builtEdges.push({
            id: `e-${skNodeId}-${ev.id}`,
            source: skNodeId,
            target: ev.id,
            animated: ev.id === 'ev-interview',
            style: { stroke: '#0284C7', strokeWidth: 1.6, opacity: 0.75 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#0284C7' },
          });
        }
      });
    });

    topCareers.forEach((ev, idx) => {
      const cId = `career-${ev.career.id}`;
      meta[cId] = {
        id: cId,
        label: ev.career.title,
        kind: 'Career',
        proficiency: ev.suitabilityScore,
        summary: ev.career.summary,
        evidenceItems: ev.matchRationale,
        relatedProjects: profile.projects.map((p) => p.title),
        relatedCareers: [ev.career.title],
        connectedNames: ev.matchedSkills,
      };

      builtNodes.push({
        id: cId,
        position: { x: 640, y: 80 + idx * 150 },
        data: {
          label: (
            <div className="text-left">
              <div className="text-[10px] font-mono uppercase text-[#0369A1]">Target Career</div>
              <div className="text-xs font-bold text-slate-900">{ev.career.title}</div>
              <div className="text-[10px] font-mono text-emerald-600 font-semibold">
                {ev.suitabilityScore}% illustrative fit
              </div>
            </div>
          ),
        },
        style: {
          background: '#FFFFFF',
          border: '2px solid #0284C7',
          borderRadius: 16,
          padding: '10px 14px',
          width: 195,
          boxShadow: '0 8px 20px rgba(2, 132, 199, 0.14)',
        },
      });

      evidenceNodes.forEach((evNode) => {
        builtEdges.push({
          id: `e-${evNode.id}-${cId}`,
          source: evNode.id,
          target: cId,
          style: { stroke: '#0EA5E9', strokeWidth: 1.5, opacity: 0.6 },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#0EA5E9' },
        });
      });
    });

    return { nodes: builtNodes, edges: builtEdges, metadataMap: meta };
  }, [profile, careerEvaluations, resumeAnalysis, activeReport]);

  const filteredNodes = useMemo(() => {
    if (filterKind === 'All') return nodes;
    return nodes.filter((n) => metadataMap[n.id]?.kind === filterKind);
  }, [nodes, filterKind, metadataMap]);

  const activeMeta =
    metadataMap[selectedId] ?? metadataMap[Object.keys(metadataMap)[0]];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            Skill Evidence Graph
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Trace How Evidence Connects Skills to Careers
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Click any skill, project, interview, or career node to inspect the underlying proof.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white border border-sky-100 rounded-xl p-1 shadow-xs">
          {(['All', 'Skill', 'Evidence', 'Career'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilterKind(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterKind === k
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 matte-card-elevated rounded-2xl overflow-hidden h-[560px] relative bg-[#F8FBFD]">
          <ReactFlow
            nodes={filteredNodes}
            edges={filterKind === 'All' ? edges : []}
            fitView
            onNodeClick={(_, node) => setSelectedId(node.id)}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#CBD5E1" gap={24} />
            <Controls />
          </ReactFlow>

          <div className="absolute top-3 left-3 glass-pill rounded-xl px-3 py-2 text-[11px] text-slate-700 font-medium flex items-center gap-3 pointer-events-none">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0284C7]" /> Skills
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0EA5E9]" /> Evidence &amp; Careers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600" /> Interview Signal
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 glass-panel-3d rounded-2xl p-6 flex flex-col justify-between">
          {activeMeta ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                    {activeMeta.kind} Inspector
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">{activeMeta.label}</h2>
                </div>
                {typeof activeMeta.proficiency === 'number' && (
                  <ScoreBadge score={activeMeta.proficiency} size="sm" />
                )}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{activeMeta.summary}</p>

              <div className="pt-3 border-t border-sky-100">
                <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Supporting Evidence
                </p>
                <ul className="space-y-1.5">
                  {activeMeta.evidenceItems.map((ev) => (
                    <li
                      key={ev}
                      className="text-xs text-slate-800 px-3 py-2 rounded-lg bg-white border border-sky-100"
                    >
                      {ev}
                    </li>
                  ))}
                </ul>
              </div>

              {activeMeta.relatedProjects.length > 0 && (
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[#0369A1]" />
                    Related Projects
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeMeta.relatedProjects.map((proj) => (
                      <span
                        key={proj}
                        className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-xs text-[#0369A1] font-medium"
                      >
                        {proj}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-[#0284C7]" />
                  Connected Career Opportunities
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeMeta.relatedCareers.map((cr) => (
                    <span
                      key={cr}
                      className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-xs text-[#0284C7] font-medium"
                    >
                      {cr}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Select a node on the graph to inspect it.</div>
          )}

          <div className="mt-6 pt-4 border-t border-sky-100 flex items-center justify-between">
            <Link
              to="/roadmap"
              className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1"
            >
              <GitBranch className="w-3.5 h-3.5" />
              Close gaps in Roadmap
            </Link>
            <Link
              to="/interview"
              className="text-xs font-medium text-slate-600 hover:text-[#0284C7] inline-flex items-center gap-1"
            >
              <MessageSquareCode className="w-3.5 h-3.5 text-emerald-600" />
              Verify via Interview
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      <div className="matte-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Award className="w-5 h-5 text-emerald-600" />
          <p className="text-xs text-slate-600">
            Example chain:{' '}
            <strong className="text-slate-900">
              Python → Student Performance Prediction → AI/ML Engineer
            </strong>{' '}
            and{' '}
            <strong className="text-slate-900">
              Communication → Mock Interview → Interview Readiness
            </strong>
          </p>
        </div>
        <Link to="/careers" className="text-xs font-semibold text-[#0284C7] hover:underline">
          Compare Career Fit →
        </Link>
      </div>
    </div>
  );
};
