import React, { useState } from 'react';
import { GitBranch, Zap, Shield, BarChart3, Users, Rocket, CheckCircle, ArrowRight, Play, Star, Award, TrendingUp } from 'lucide-react';

const WelcomePage = ({ onShowAuth }) => {
  const [activeFeature, setActiveFeature] = useState(0);

  const features = [
    {
      icon: <GitBranch className="w-8 h-8" />,
      title: "Git Integration",
      description: "Seamless integration with GitHub, GitLab, and Bitbucket repositories",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "Lightning Fast",
      description: "Optimized build processes with intelligent caching and parallel execution",
      color: "from-yellow-500 to-orange-500"
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Enterprise Security",
      description: "Bank-grade security with role-based access control and audit logs",
      color: "from-green-500 to-emerald-500"
    },
    {
      icon: <BarChart3 className="w-8 h-8" />,
      title: "Advanced Analytics",
      description: "Comprehensive insights into build performance and deployment metrics",
      color: "from-purple-500 to-indigo-500"
    }
  ];

  const stats = [
    { number: "99.9%", label: "Uptime", icon: <TrendingUp className="w-6 h-6" /> },
    { number: "10M+", label: "Deployments", icon: <Rocket className="w-6 h-6" /> },
    { number: "50K+", label: "Developers", icon: <Users className="w-6 h-6" /> },
    { number: "24/7", label: "Support", icon: <Award className="w-6 h-6" /> }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-green-50 relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute inset-0">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-emerald-200/30 to-green-300/20 rounded-full -translate-y-48 translate-x-48"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gradient-to-tr from-blue-200/30 to-cyan-300/20 rounded-full translate-y-40 -translate-x-40"></div>
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-gradient-to-br from-purple-200/20 to-indigo-300/20 rounded-full -translate-x-1/2 -translate-y-1/2"></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="px-6 py-6">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg">
                <GitBranch className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">CI/CD Platform</h1>
                <p className="text-sm text-gray-600">Enterprise Automation</p>
              </div>
            </div>
            <button
              onClick={onShowAuth}
              className="flex items-center space-x-2 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Hero Section */}
        <section className="px-6 py-20">
          <div className="max-w-7xl mx-auto text-center">
            <div className="mb-8">
              <div className="inline-flex items-center space-x-2 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full border border-gray-200 shadow-lg mb-6">
                <Star className="w-4 h-4 text-yellow-500" />
                <span className="text-sm font-medium text-gray-700">Trusted by 50,000+ developers worldwide</span>
              </div>
              
              <h1 className="text-5xl lg:text-7xl font-bold mb-6 leading-tight">
                <span className="bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Deploy with
                </span>
                <br />
                <span className="text-gray-900">Confidence</span>
              </h1>
              
              <p className="text-xl text-gray-600 mb-10 leading-relaxed max-w-3xl mx-auto">
                🚀 The most advanced CI/CD platform for modern development teams. 
                Automate your deployments, monitor performance, and scale with enterprise-grade reliability.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-16">
              <button
                onClick={onShowAuth}
                className="flex items-center space-x-3 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white px-8 py-4 rounded-2xl text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-200 transform hover:scale-105"
              >
                <Play className="w-5 h-5" />
                <span>Start Free Trial</span>
              </button>
              
              <button className="flex items-center space-x-3 bg-white/80 backdrop-blur-sm hover:bg-white text-gray-700 hover:text-gray-900 px-8 py-4 rounded-2xl text-lg font-semibold border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105">
                <span>Watch Demo</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-20">
              {stats.map((stat, index) => (
                <div key={index} className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                  <div className="flex items-center justify-center mb-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-green-600 rounded-xl flex items-center justify-center text-white">
                      {stat.icon}
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900 mb-1">{stat.number}</div>
                  <div className="text-sm text-gray-600 font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="px-6 py-20 bg-white/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">
                Everything you need to ship faster
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Powerful features designed for modern development workflows
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Feature List */}
              <div className="space-y-6">
                {features.map((feature, index) => (
                  <div
                    key={index}
                    className={`p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                      activeFeature === index
                        ? 'bg-white border-emerald-200 shadow-xl'
                        : 'bg-white/80 border-gray-200 shadow-lg hover:shadow-xl'
                    }`}
                    onClick={() => setActiveFeature(index)}
                  >
                    <div className="flex items-start space-x-4">
                      <div className={`w-16 h-16 bg-gradient-to-r ${feature.color} rounded-xl flex items-center justify-center text-white shadow-lg`}>
                        {feature.icon}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                        <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                      </div>
                      <CheckCircle className={`w-6 h-6 ${activeFeature === index ? 'text-emerald-500' : 'text-gray-300'}`} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Feature Visualization */}
              <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 shadow-2xl">
                <div className="bg-gray-800 rounded-lg p-4 mb-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 bg-emerald-500 rounded w-3/4 animate-pulse"></div>
                    <div className="h-2 bg-blue-500 rounded w-1/2"></div>
                    <div className="h-2 bg-purple-500 rounded w-5/6"></div>
                    <div className="h-2 bg-yellow-500 rounded w-2/3 animate-pulse"></div>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-emerald-400 text-lg font-semibold mb-2">
                    ✅ Build Successful
                  </div>
                  <div className="text-gray-400 text-sm">
                    Deployed in 2m 34s
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="px-6 py-20">
          <div className="max-w-4xl mx-auto text-center">
            <div className="bg-gradient-to-r from-emerald-600 to-green-600 rounded-3xl p-12 shadow-2xl relative overflow-hidden">
              {/* Background Pattern */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"></div>
              <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-24 translate-x-24"></div>
              
              <div className="relative z-10">
                <h2 className="text-4xl font-bold text-white mb-4">
                  Ready to transform your deployment process?
                </h2>
                <p className="text-xl text-emerald-100 mb-8 max-w-2xl mx-auto">
                  Join thousands of developers who trust our platform for their CI/CD needs.
                  Start your free trial today - no credit card required.
                </p>
                
                <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6">
                  <button
                    onClick={onShowAuth}
                    className="flex items-center space-x-3 bg-white text-emerald-600 hover:text-emerald-700 px-8 py-4 rounded-2xl text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-200 transform hover:scale-105"
                  >
                    <span>Start Free Trial</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                  
                  <div className="text-emerald-100 text-sm">
                    ✨ 14-day free trial • No setup fees • Cancel anytime
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Credentials */}
        <section className="px-6 py-12 bg-white/50 backdrop-blur-sm">
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-lg">
              <h3 className="text-xl font-semibold text-gray-900 mb-4 text-center">
                🎯 Try the Demo
              </h3>
              <p className="text-gray-600 text-center mb-6">
                Experience the full platform with these demo credentials:
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                  <div className="text-sm font-medium text-purple-800 mb-2">👑 Administrator</div>
                  <div className="text-xs text-purple-600 space-y-1">
                    <div><strong>Username:</strong> admin</div>
                    <div><strong>Password:</strong> admin123</div>
                  </div>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="text-sm font-medium text-blue-800 mb-2">👤 Regular User</div>
                  <div className="text-xs text-blue-600 space-y-1">
                    <div><strong>Username:</strong> user</div>
                    <div><strong>Password:</strong> user123</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="px-6 py-8 border-t border-gray-200 bg-white/80 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto text-center">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-green-600 rounded-lg flex items-center justify-center">
                <GitBranch className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-semibold text-gray-900">CI/CD Platform</span>
            </div>
            <p className="text-gray-600 text-sm">
              © 2024 CI/CD Automation Platform. Built with ❤️ for developers.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default WelcomePage;
