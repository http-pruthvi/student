'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Loading } from '@/components/ui/Loading';

interface Project {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  githubUrl?: string;
  demoUrl?: string;
  imageUrl?: string;
}

interface Certificate {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  expirationDate?: string;
  credentialUrl?: string;
}

interface Portfolio {
  id: string;
  title: string;
  description: string;
  projects: Project[];
  skills: string[];
  certificates: Certificate[];
  github_username: string;
  linkedin_url: string;
  website_url: string;
  is_public: boolean;
}

const PortfolioPage: React.FC = () => {
  const router = useRouter();
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchPortfolio();
  }, []);

  const fetchPortfolio = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/portfolio');
      const data = await response.json();

      if (data.success) {
        setPortfolio(data.data);
      } else {
        // If no portfolio exists, initialize with empty data
        setPortfolio({
          id: '',
          title: 'My Portfolio',
          description: 'Welcome to my professional portfolio',
          projects: [],
          skills: [],
          certificates: [],
          github_username: '',
          linkedin_url: '',
          website_url: '',
          is_public: false
        });
      }
    } catch (err) {
      setError('Failed to load portfolio');
    } finally {
      setLoading(false);
    }
  };

  const savePortfolio = async () => {
    try {
      setSaving(true);
      setError(null);

      const url = portfolio?.id
        ? `/api/portfolio/${portfolio.id}`
        : '/api/portfolio';

      const method = portfolio?.id ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(portfolio),
      });

      const data = await response.json();

      if (data.success) {
        if (!portfolio?.id) {
          setPortfolio(data.data);
        }
        // Show success message
      } else {
        setError(data.message || 'Failed to save portfolio');
      }
    } catch (err) {
      setError('Failed to save portfolio');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof Portfolio, value: any) => {
    setPortfolio(prev => prev ? { ...prev, [field]: value } : null);
  };

  const addProject = () => {
    const newProject: Project = {
      id: Date.now().toString(),
      title: '',
      description: '',
      technologies: [],
      githubUrl: '',
      demoUrl: '',
      imageUrl: ''
    };

    setPortfolio(prev => prev ? {
      ...prev,
      projects: [...prev.projects, newProject]
    } : null);
  };

  const updateProject = (id: string, field: keyof Project, value: any) => {
    setPortfolio(prev => prev ? {
      ...prev,
      projects: prev.projects.map(project =>
        project.id === id ? { ...project, [field]: value } : project
      )
    } : null);
  };

  const removeProject = (id: string) => {
    setPortfolio(prev => prev ? {
      ...prev,
      projects: prev.projects.filter(project => project.id !== id)
    } : null);
  };

  const addCertificate = () => {
    const newCertificate: Certificate = {
      id: Date.now().toString(),
      title: '',
      issuer: '',
      issueDate: '',
      expirationDate: '',
      credentialUrl: ''
    };

    setPortfolio(prev => prev ? {
      ...prev,
      certificates: [...prev.certificates, newCertificate]
    } : null);
  };

  const updateCertificate = (id: string, field: keyof Certificate, value: any) => {
    setPortfolio(prev => prev ? {
      ...prev,
      certificates: prev.certificates.map(certificate =>
        certificate.id === id ? { ...certificate, [field]: value } : certificate
      )
    } : null);
  };

  const removeCertificate = (id: string) => {
    setPortfolio(prev => prev ? {
      ...prev,
      certificates: prev.certificates.filter(certificate => certificate.id !== id)
    } : null);
  };

  const addSkill = (skill: string) => {
    if (skill && !portfolio?.skills.includes(skill)) {
      setPortfolio(prev => prev ? {
        ...prev,
        skills: [...prev.skills, skill]
      } : null);
    }
  };

  const removeSkill = (skill: string) => {
    setPortfolio(prev => prev ? {
      ...prev,
      skills: prev.skills.filter(s => s !== skill)
    } : null);
  };

  if (loading) return <Loading />;
  if (error) return <div className="text-red-600 p-4">{error}</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Portfolio Builder</h1>
              <p className="text-gray-600 mt-2">
                Create and showcase your projects, skills, and achievements
              </p>
            </div>
            <div className="flex space-x-3">
              <Button
                variant="outline"
                onClick={() => router.push('/portfolio/preview')}
              >
                Preview
              </Button>
              <Button
                onClick={savePortfolio}
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {saving ? 'Saving...' : 'Save Portfolio'}
              </Button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-8 border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Overview' },
              { id: 'projects', name: 'Projects' },
              { id: 'certificates', name: 'Certificates' },
              { id: 'settings', name: 'Settings' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Basic Info */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Portfolio Title
                  </label>
                  <Input
                    value={portfolio?.title || ''}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="e.g., Your Name's Portfolio"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    GitHub Username
                  </label>
                  <Input
                    value={portfolio?.github_username || ''}
                    onChange={(e) => handleInputChange('github_username', e.target.value)}
                    placeholder="your-github-username"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <Textarea
                    value={portfolio?.description || ''}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="Tell us about yourself and your professional journey..."
                    rows={4}
                  />
                </div>
              </div>
            </Card>

            {/* Skills */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Skills</h2>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Add Skills
                </label>
                <div className="flex">
                  <Input
                    placeholder="Enter a skill and press Enter"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        addSkill((e.target as HTMLInputElement).value);
                        (e.target as HTMLInputElement).value = '';
                      }
                    }}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {portfolio?.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                  >
                    {skill}
                    <button
                      onClick={() => removeSkill(skill)}
                      className="ml-2 text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-900">Projects</h2>
              <Button onClick={addProject} className="bg-blue-600 hover:bg-blue-700">
                Add Project
              </Button>
            </div>

            {portfolio?.projects.length === 0 ? (
              <Card className="p-12 text-center">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h3>
                <p className="text-gray-500 mb-4">
                  Add your first project to showcase your work
                </p>
                <Button onClick={addProject} className="bg-blue-600 hover:bg-blue-700">
                  Add Project
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {portfolio?.projects.map((project) => (
                  <Card key={project.id} className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <Input
                        value={project.title}
                        onChange={(e) => updateProject(project.id, 'title', e.target.value)}
                        placeholder="Project Title"
                        className="text-lg font-semibold"
                      />
                      <button
                        onClick={() => removeProject(project.id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>

                    <div className="mb-4">
                      <Textarea
                        value={project.description}
                        onChange={(e) => updateProject(project.id, 'description', e.target.value)}
                        placeholder="Project description..."
                        rows={3}
                      />
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Technologies
                      </label>
                      <Input
                        value={project.technologies.join(', ')}
                        onChange={(e) => updateProject(project.id, 'technologies', e.target.value.split(',').map(t => t.trim()))}
                        placeholder="e.g., React, Node.js, MongoDB"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          GitHub URL
                        </label>
                        <Input
                          value={project.githubUrl || ''}
                          onChange={(e) => updateProject(project.id, 'githubUrl', e.target.value)}
                          placeholder="https://github.com/username/repo"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Demo URL
                        </label>
                        <Input
                          value={project.demoUrl || ''}
                          onChange={(e) => updateProject(project.id, 'demoUrl', e.target.value)}
                          placeholder="https://demo-url.com"
                        />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'certificates' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-900">Certificates</h2>
              <Button onClick={addCertificate} className="bg-blue-600 hover:bg-blue-700">
                Add Certificate
              </Button>
            </div>

            {portfolio?.certificates.length === 0 ? (
              <Card className="p-12 text-center">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No certificates yet</h3>
                <p className="text-gray-500 mb-4">
                  Add your certificates to showcase your achievements
                </p>
                <Button onClick={addCertificate} className="bg-blue-600 hover:bg-blue-700">
                  Add Certificate
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {portfolio?.certificates.map((certificate) => (
                  <Card key={certificate.id} className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <Input
                        value={certificate.title}
                        onChange={(e) => updateCertificate(certificate.id, 'title', e.target.value)}
                        placeholder="Certificate Title"
                        className="text-lg font-semibold"
                      />
                      <button
                        onClick={() => removeCertificate(certificate.id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Issuer
                        </label>
                        <Input
                          value={certificate.issuer}
                          onChange={(e) => updateCertificate(certificate.id, 'issuer', e.target.value)}
                          placeholder="e.g., Coursera, Udemy"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Issue Date
                        </label>
                        <Input
                          type="date"
                          value={certificate.issueDate}
                          onChange={(e) => updateCertificate(certificate.id, 'issueDate', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Expiration Date (Optional)
                        </label>
                        <Input
                          type="date"
                          value={certificate.expirationDate || ''}
                          onChange={(e) => updateCertificate(certificate.id, 'expirationDate', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Credential URL
                        </label>
                        <Input
                          value={certificate.credentialUrl || ''}
                          onChange={(e) => updateCertificate(certificate.id, 'credentialUrl', e.target.value)}
                          placeholder="https://credential-url.com"
                        />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Visibility Settings</h2>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-gray-900">Make Portfolio Public</h3>
                  <p className="text-sm text-gray-500">
                    Allow others to view your portfolio
                  </p>
                </div>
                <button
                  onClick={() => handleInputChange('is_public', !portfolio?.is_public)}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${portfolio?.is_public ? 'bg-blue-600' : 'bg-gray-200'
                    }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${portfolio?.is_public ? 'translate-x-5' : 'translate-x-0'
                      }`}
                  />
                </button>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">External Links</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    LinkedIn Profile
                  </label>
                  <Input
                    value={portfolio?.linkedin_url || ''}
                    onChange={(e) => handleInputChange('linkedin_url', e.target.value)}
                    placeholder="https://linkedin.com/in/your-profile"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Personal Website
                  </label>
                  <Input
                    value={portfolio?.website_url || ''}
                    onChange={(e) => handleInputChange('website_url', e.target.value)}
                    placeholder="https://your-website.com"
                  />
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default PortfolioPage;