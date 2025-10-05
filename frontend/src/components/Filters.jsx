import React, { useState, useEffect } from 'react';
import { Search, Filter, Download } from 'lucide-react';

const Filters = ({ onFilterChange }) => {
  const [filters, setFilters] = useState({
    search: '',
    regions: 'All Regions',
    currencies: 'All Currencies',
    pmts: 'All Pmts',
    paymentMethods: 'All Payment_methods'
  });

  const [filterOptions, setFilterOptions] = useState({
    regions: [],
    currencies: [],
    payment_method_types: [],
    payment_methods: []
  });

  // Load filter options from API
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/gateways/filters/options');
        
        if (response.ok) {
          const options = await response.json();
          console.log('✅ Loaded filter options:', {
            regions: options.regions?.length || 0,
            currencies: options.currencies?.length || 0,
            payment_method_types: options.payment_method_types?.length || 0,
            payment_methods: options.payment_methods?.length || 0
          });
          setFilterOptions(options);
        } else {
          console.error('Failed to load filter options:', response.status);
        }
      } catch (error) {
        console.error('Error loading filter options:', error);
        // Fallback to empty options if API fails
        setFilterOptions({
          regions: [],
          currencies: [],
          payment_method_types: [],
          payment_methods: []
        });
      }
    };

    loadFilterOptions();
  }, []);

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    if (onFilterChange) {
      onFilterChange(newFilters);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
      {/* Filters Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center space-x-2">
          <Filter className="w-5 h-5 text-gray-600" />
          <span className="text-lg font-medium text-gray-900">Filters</span>
        </div>
        <button className="flex items-center space-x-2 bg-gray-50 text-gray-700 px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors">
          <Download className="w-4 h-4" />
          <span className="text-sm font-medium">EXPORT</span>
        </button>
      </div>

      {/* Filter Controls */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search by Keyword"
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
        </div>

        {/* All Regions Dropdown */}
        <div className="relative">
          <select
            value={filters.regions}
            onChange={(e) => handleFilterChange('regions', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm appearance-none bg-white"
          >
            <option value="All Regions">All Regions</option>
            {filterOptions.regions.map((region) => (
              <option key={region} value={region}>{region}</option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* All Currencies Dropdown */}
        <div className="relative">
          <select
            value={filters.currencies}
            onChange={(e) => handleFilterChange('currencies', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm appearance-none bg-white"
          >
            <option value="All Currencies">All Currencies</option>
            {filterOptions.currencies.map((currency) => (
              <option key={currency} value={currency}>{currency}</option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* All Payment Method Types Dropdown */}
        <div className="relative">
          <select
            value={filters.pmts}
            onChange={(e) => handleFilterChange('pmts', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm appearance-none bg-white"
          >
            <option value="All Pmts">All PM Types</option>
            {filterOptions.payment_method_types.map((pmType) => (
              <option key={pmType} value={pmType}>{pmType}</option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* All Payment Methods Dropdown */}
        <div className="relative">
          <select
            value={filters.paymentMethods}
            onChange={(e) => handleFilterChange('paymentMethods', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm appearance-none bg-white"
          >
            <option value="All Payment_methods">All Payment Methods</option>
            {filterOptions.payment_methods.slice(0, 50).map((pmMethod) => (
              <option key={pmMethod} value={pmMethod}>{pmMethod}</option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Filters;
